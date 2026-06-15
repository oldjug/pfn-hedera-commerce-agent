import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

import type { CommerceOrder, PaymentProof } from "./types";

const TOKEN_VERSION = 1;
const ORDER_TTL_MS = 30 * 60 * 1000;
const VERIFICATION_TTL_MS = 30 * 60 * 1000;

export const STORE_MANAGER_STARTER_PACK = {
  id: "store-manager-starter-pack",
  name: "Store Manager Starter Pack",
  description:
    "A compact digital operations pack for product setup, order handoff, and fulfillment review.",
} as const;

type SignedOrderPayload = {
  version: typeof TOKEN_VERSION;
  kind: "commerce_order";
  order: CommerceOrder;
};

type SignedVerificationPayload = {
  version: typeof TOKEN_VERSION;
  kind: "payment_verification";
  order: CommerceOrder;
  proof: PaymentProof;
  expiresAt: string;
};

export type CommerceConfig = {
  recipientAccountId: string;
  amountHbar: string;
  mirrorNodeUrl: string;
  signingSecret: string;
  proofTopicId?: string;
};

function base64UrlEncode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64UrlDecode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(encodedPayload: string, secret: string) {
  return createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

function createSignedToken(payload: object, secret: string) {
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  return `${encodedPayload}.${signPayload(encodedPayload, secret)}`;
}

function readSignedToken<T>(token: string, secret: string): T {
  const [encodedPayload, signature, extra] = token.split(".");

  if (!encodedPayload || !signature || extra) {
    throw new Error("The signed token is malformed.");
  }

  const expectedSignature = signPayload(encodedPayload, secret);
  const supplied = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);

  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    throw new Error("The signed token is invalid.");
  }

  try {
    return JSON.parse(base64UrlDecode(encodedPayload)) as T;
  } catch {
    throw new Error("The signed token payload is invalid.");
  }
}

export function hbarToTinybars(amountHbar: string) {
  if (!/^\d+(?:\.\d{1,8})?$/.test(amountHbar)) {
    throw new Error("HEDERA_PAYMENT_AMOUNT_HBAR must have at most 8 decimals.");
  }

  const [whole, decimal = ""] = amountHbar.split(".");
  const fractional = decimal.padEnd(8, "0");
  return (BigInt(whole) * 100_000_000n + BigInt(fractional || "0")).toString();
}

export function getCommerceConfig(): CommerceConfig {
  const network = process.env.HEDERA_NETWORK?.trim() || "testnet";
  const recipientAccountId = process.env.HEDERA_RECIPIENT_ACCOUNT_ID?.trim();
  const signingSecret = process.env.ORDER_SIGNING_SECRET?.trim();
  const amountHbar = process.env.HEDERA_PAYMENT_AMOUNT_HBAR?.trim() || "1";
  const mirrorNodeUrl =
    process.env.HEDERA_MIRROR_NODE_URL?.trim() ||
    "https://testnet.mirrornode.hedera.com";

  if (network !== "testnet") {
    throw new Error("HEDERA_NETWORK must remain testnet for this bounty demo.");
  }

  if (!recipientAccountId || !/^0\.0\.\d+$/.test(recipientAccountId)) {
    throw new Error(
      "Set HEDERA_RECIPIENT_ACCOUNT_ID to a valid Hedera testnet account.",
    );
  }

  if (!signingSecret || signingSecret.length < 32) {
    throw new Error(
      "Set ORDER_SIGNING_SECRET to a server-only value of at least 32 characters.",
    );
  }

  hbarToTinybars(amountHbar);

  return {
    recipientAccountId,
    amountHbar,
    mirrorNodeUrl: mirrorNodeUrl.replace(/\/+$/, ""),
    signingSecret,
    proofTopicId: process.env.HEDERA_PROOF_TOPIC_ID?.trim() || undefined,
  };
}

export function createCommerceOrder(
  config: CommerceConfig,
  now = new Date(),
): CommerceOrder {
  const expiresAt = new Date(now.getTime() + ORDER_TTL_MS);
  const orderId = `HCA-${randomUUID().split("-")[0].toUpperCase()}`;

  return {
    orderId,
    product: STORE_MANAGER_STARTER_PACK,
    network: "testnet",
    recipientAccountId: config.recipientAccountId,
    amountHbar: config.amountHbar,
    expectedTinybars: hbarToTinybars(config.amountHbar),
    memo: `PFN-COMMERCE:${orderId}`,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };
}

export function issueOrderToken(order: CommerceOrder, secret: string) {
  const payload: SignedOrderPayload = {
    version: TOKEN_VERSION,
    kind: "commerce_order",
    order,
  };
  return createSignedToken(payload, secret);
}

export function readOrderToken(
  token: string,
  secret: string,
  now = new Date(),
) {
  const payload = readSignedToken<SignedOrderPayload>(token, secret);

  if (
    payload.version !== TOKEN_VERSION ||
    payload.kind !== "commerce_order" ||
    !payload.order
  ) {
    throw new Error("The order token has an unsupported payload.");
  }

  if (new Date(payload.order.expiresAt).getTime() <= now.getTime()) {
    throw new Error("The payment request has expired.");
  }

  return payload.order;
}

export function issueVerificationToken(
  order: CommerceOrder,
  proof: PaymentProof,
  secret: string,
  now = new Date(),
) {
  const payload: SignedVerificationPayload = {
    version: TOKEN_VERSION,
    kind: "payment_verification",
    order,
    proof,
    expiresAt: new Date(now.getTime() + VERIFICATION_TTL_MS).toISOString(),
  };
  return createSignedToken(payload, secret);
}

export function readVerificationToken(
  token: string,
  secret: string,
  now = new Date(),
) {
  const payload = readSignedToken<SignedVerificationPayload>(token, secret);

  if (
    payload.version !== TOKEN_VERSION ||
    payload.kind !== "payment_verification" ||
    !payload.order ||
    !payload.proof
  ) {
    throw new Error("The verification token has an unsupported payload.");
  }

  if (new Date(payload.expiresAt).getTime() <= now.getTime()) {
    throw new Error("The verified unlock authorization has expired.");
  }

  const requiredCheckKeys = new Set<PaymentProof["checks"][number]["key"]>([
    "status",
    "recipient",
    "amount",
    "memo",
  ]);
  const successfulCheckKeys = new Set(
    payload.proof.checks
      .filter((check) => check.passed)
      .map((check) => check.key),
  );

  if (
    requiredCheckKeys.size !== successfulCheckKeys.size ||
    [...requiredCheckKeys].some((key) => !successfulCheckKeys.has(key))
  ) {
    throw new Error("The verification token does not contain complete proof.");
  }

  return {
    order: payload.order,
    proof: payload.proof,
  };
}
