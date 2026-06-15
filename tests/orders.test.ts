import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createCommerceOrder,
  hbarToTinybars,
  issueOrderToken,
  issueVerificationToken,
  readOrderToken,
  readVerificationToken,
  type CommerceConfig,
} from "../src/lib/commerce/orders";
import type { PaymentProof } from "../src/lib/commerce/types";

const config: CommerceConfig = {
  recipientAccountId: "0.0.1234",
  amountHbar: "1.25",
  mirrorNodeUrl: "https://testnet.mirrornode.hedera.com",
  signingSecret: "test-secret-that-is-more-than-32-characters",
};
const now = new Date("2026-06-14T12:00:00.000Z");

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("commerce order tokens", () => {
  it("converts HBAR amounts to tinybars exactly", () => {
    expect(hbarToTinybars("1.25")).toBe("125000000");
    expect(hbarToTinybars("0.00000001")).toBe("1");
  });

  it("round-trips a signed order and rejects tampering", () => {
    const order = createCommerceOrder(config, now);
    const token = issueOrderToken(order, config.signingSecret);

    expect(
      readOrderToken(token, config.signingSecret, new Date(now.getTime() + 1)),
    ).toEqual(order);
    expect(() =>
      readOrderToken(`${token}x`, config.signingSecret, now),
    ).toThrow("invalid");
  });

  it("only accepts complete signed verification proof", () => {
    const order = createCommerceOrder(config, now);
    const proof: PaymentProof = {
      transactionId: "0.0.100@1.2",
      consensusTimestamp: "1.2",
      mirrorNodeUrl: "https://mirror.test/transaction",
      verifiedAt: now.toISOString(),
      checks: [
        {
          key: "status",
          label: "status",
          passed: true,
          expected: "SUCCESS",
          observed: "SUCCESS",
        },
        {
          key: "recipient",
          label: "recipient",
          passed: true,
          expected: order.recipientAccountId,
          observed: order.recipientAccountId,
        },
        {
          key: "amount",
          label: "amount",
          passed: true,
          expected: order.expectedTinybars,
          observed: order.expectedTinybars,
        },
        {
          key: "memo",
          label: "memo",
          passed: true,
          expected: order.memo,
          observed: order.memo,
        },
      ],
    };
    const token = issueVerificationToken(
      order,
      proof,
      config.signingSecret,
      now,
    );

    expect(
      readVerificationToken(
        token,
        config.signingSecret,
        new Date(now.getTime() + 1),
      ),
    ).toEqual({ order, proof });
  });

  it("rejects a signed verification token with incomplete proof", () => {
    const order = createCommerceOrder(config, now);
    const incompleteProof: PaymentProof = {
      transactionId: "0.0.100@1.2",
      consensusTimestamp: "1.2",
      mirrorNodeUrl: "https://mirror.test/transaction",
      verifiedAt: now.toISOString(),
      checks: [
        {
          key: "status",
          label: "status",
          passed: true,
          expected: "SUCCESS",
          observed: "SUCCESS",
        },
      ],
    };
    const token = issueVerificationToken(
      order,
      incompleteProof,
      config.signingSecret,
      now,
    );

    expect(() =>
      readVerificationToken(
        token,
        config.signingSecret,
        new Date(now.getTime() + 1),
      ),
    ).toThrow("complete proof");
  });

  it("rejects configuration outside Hedera testnet", async () => {
    vi.stubEnv("HEDERA_NETWORK", "mainnet");
    vi.stubEnv("HEDERA_RECIPIENT_ACCOUNT_ID", "0.0.1234");
    vi.stubEnv(
      "ORDER_SIGNING_SECRET",
      "test-secret-that-is-more-than-32-characters",
    );

    const { getCommerceConfig } = await import(
      "../src/lib/commerce/orders"
    );

    expect(() => getCommerceConfig()).toThrow("must remain testnet");
  });
});
