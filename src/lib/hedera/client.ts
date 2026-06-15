import "server-only";

import type { CommerceConfig } from "@/lib/commerce/orders";

type MirrorTransfer = {
  account: string;
  amount: number;
};

export type MirrorTransaction = {
  consensus_timestamp?: string;
  memo_base64?: string | null;
  name?: string;
  result?: string;
  transaction_id?: string;
  transfers?: MirrorTransfer[];
};

type MirrorTransactionResponse = {
  transactions?: MirrorTransaction[];
};

export function normalizeTransactionId(transactionId: string) {
  const trimmed = transactionId.trim();
  const atMatch = trimmed.match(/^(\d+\.\d+\.\d+)@(\d+)\.(\d+)$/);

  if (atMatch) {
    return `${atMatch[1]}-${atMatch[2]}-${atMatch[3]}`;
  }

  if (/^\d+\.\d+\.\d+-\d+-\d+$/.test(trimmed)) {
    return trimmed;
  }

  throw new Error(
    "Use a Hedera transaction ID such as 0.0.123@1700000000.123456789.",
  );
}

export async function fetchMirrorTransaction(
  transactionId: string,
  config: Pick<CommerceConfig, "mirrorNodeUrl">,
  fetcher: typeof fetch = fetch,
) {
  const normalizedId = normalizeTransactionId(transactionId);
  const endpoint = `${config.mirrorNodeUrl}/api/v1/transactions/${encodeURIComponent(normalizedId)}`;
  const response = await fetcher(endpoint, {
    cache: "no-store",
    headers: {
      accept: "application/json",
    },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(
        "The transaction is not available on the Hedera testnet mirror node yet.",
      );
    }

    throw new Error(
      `The Hedera mirror node returned HTTP ${response.status}.`,
    );
  }

  const body = (await response.json()) as
    | MirrorTransactionResponse
    | MirrorTransaction;
  const responseTransactions = (body as MirrorTransactionResponse).transactions;
  const transactions = Array.isArray(responseTransactions)
    ? responseTransactions
    : [body as MirrorTransaction];
  const transaction =
    transactions.find(
      (candidate) =>
        candidate.result?.toUpperCase() === "SUCCESS" &&
        candidate.name?.toUpperCase() === "CRYPTOTRANSFER",
    ) ?? transactions[0];

  if (!transaction) {
    throw new Error("The mirror node returned no matching transaction.");
  }

  return {
    transaction,
    endpoint,
  };
}
