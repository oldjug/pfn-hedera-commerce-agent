import { createHash } from "node:crypto";

import { projectHcsProof } from "@/lib/hedera/proofTopic";

import type { CommerceOrder, CommerceReceipt, PaymentProof } from "./types";

export function createCommerceReceipt(
  order: CommerceOrder,
  proof: PaymentProof,
  options?: {
    now?: Date;
    topicId?: string;
  },
): CommerceReceipt {
  const issuedAt = (options?.now ?? new Date()).toISOString();
  const proofHash = createHash("sha256")
    .update(
      JSON.stringify({
        orderId: order.orderId,
        transactionId: proof.transactionId,
        consensusTimestamp: proof.consensusTimestamp,
        recipientAccountId: order.recipientAccountId,
        expectedTinybars: order.expectedTinybars,
        memo: order.memo,
      }),
    )
    .digest("hex");
  const receiptWithoutHcs = {
    receiptId: `receipt_${proofHash.slice(0, 16)}`,
    orderId: order.orderId,
    productName: order.product.name,
    network: order.network,
    recipientAccountId: order.recipientAccountId,
    amountHbar: order.amountHbar,
    transactionId: proof.transactionId,
    consensusTimestamp: proof.consensusTimestamp,
    issuedAt,
    proofHash,
  } satisfies Omit<CommerceReceipt, "hcsProof">;

  return {
    ...receiptWithoutHcs,
    hcsProof: projectHcsProof(receiptWithoutHcs, options?.topicId),
  };
}
