import "server-only";

import type { CommerceConfig } from "@/lib/commerce/orders";
import type {
  CommerceOrder,
  PaymentProof,
  VerificationCheck,
} from "@/lib/commerce/types";

import {
  fetchMirrorTransaction,
  type MirrorTransaction,
} from "./client";

export class PaymentVerificationError extends Error {
  checks: VerificationCheck[];

  constructor(message: string, checks: VerificationCheck[]) {
    super(message);
    this.name = "PaymentVerificationError";
    this.checks = checks;
  }
}

function decodeMemo(encodedMemo?: string | null) {
  if (!encodedMemo) {
    return "";
  }

  return Buffer.from(encodedMemo, "base64")
    .toString("utf8")
    .replace(/\0+$/g, "");
}

function describeMemo(memo: string) {
  return `${JSON.stringify(memo)} (${Buffer.byteLength(memo, "utf8")} UTF-8 bytes)`;
}

function observeRecipientAmount(
  transaction: MirrorTransaction,
  recipientAccountId: string,
) {
  return (transaction.transfers ?? [])
    .filter((transfer) => transfer.account === recipientAccountId)
    .reduce((sum, transfer) => sum + BigInt(transfer.amount), 0n);
}

export async function verifyHederaPayment(
  order: CommerceOrder,
  transactionId: string,
  config: Pick<CommerceConfig, "mirrorNodeUrl">,
  options?: {
    fetcher?: typeof fetch;
    now?: Date;
  },
): Promise<PaymentProof> {
  const { transaction, endpoint } = await fetchMirrorTransaction(
    transactionId,
    config,
    options?.fetcher,
  );
  const observedMemo = decodeMemo(transaction.memo_base64);
  const observedAmount = observeRecipientAmount(
    transaction,
    order.recipientAccountId,
  );
  const isCryptoTransfer =
    transaction.name?.toUpperCase() === "CRYPTOTRANSFER";
  const checks: VerificationCheck[] = [
    {
      key: "status",
      label: "Successful Hedera crypto transfer",
      passed:
        transaction.result?.toUpperCase() === "SUCCESS" && isCryptoTransfer,
      expected: "SUCCESS / CRYPTOTRANSFER",
      observed: `${transaction.result ?? "UNKNOWN"} / ${transaction.name ?? "UNKNOWN"}`,
    },
    {
      key: "recipient",
      label: "Payment recipient",
      passed: observedAmount > 0n,
      expected: order.recipientAccountId,
      observed:
        observedAmount > 0n
          ? order.recipientAccountId
          : "No positive transfer to recipient",
    },
    {
      key: "amount",
      label: "Minimum HBAR amount",
      passed: observedAmount >= BigInt(order.expectedTinybars),
      expected: `${order.expectedTinybars} tinybars`,
      observed: `${observedAmount.toString()} tinybars`,
    },
    {
      key: "memo",
      label: "Order memo",
      passed: observedMemo === order.memo,
      expected: describeMemo(order.memo),
      observed: observedMemo ? describeMemo(observedMemo) : "No memo",
    },
  ];

  if (checks.some((check) => !check.passed)) {
    throw new PaymentVerificationError(
      "The transaction does not satisfy this payment request.",
      checks,
    );
  }

  return {
    transactionId: transaction.transaction_id ?? transactionId.trim(),
    consensusTimestamp: transaction.consensus_timestamp ?? "unavailable",
    mirrorNodeUrl: endpoint,
    verifiedAt: (options?.now ?? new Date()).toISOString(),
    checks,
  };
}
