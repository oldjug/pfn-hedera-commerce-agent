import { describe, expect, it } from "vitest";

import { createCommerceOrder } from "../src/lib/commerce/orders";
import { createCommerceReceipt } from "../src/lib/commerce/receipt";
import type { PaymentProof } from "../src/lib/commerce/types";

const order = createCommerceOrder(
  {
    recipientAccountId: "0.0.1234",
    amountHbar: "1",
    mirrorNodeUrl: "https://testnet.mirrornode.hedera.com",
    signingSecret: "test-secret-that-is-more-than-32-characters",
  },
  new Date("2026-06-14T12:00:00.000Z"),
);
const proof: PaymentProof = {
  transactionId: "0.0.999@1700000000.123456789",
  consensusTimestamp: "1700000001.000000001",
  mirrorNodeUrl: "https://mirror.test/transaction",
  verifiedAt: "2026-06-14T12:05:00.000Z",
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

describe("commerce receipt", () => {
  it("issues deterministic proof and reports HCS honestly", () => {
    const first = createCommerceReceipt(order, proof, {
      now: new Date("2026-06-14T12:06:00.000Z"),
      topicId: "0.0.5678",
    });
    const second = createCommerceReceipt(order, proof, {
      now: new Date("2026-06-14T12:07:00.000Z"),
      topicId: "0.0.5678",
    });

    expect(first.proofHash).toBe(second.proofHash);
    expect(first.hcsProof).toMatchObject({
      status: "manual_signer_required",
      topicId: "0.0.5678",
    });
  });
});
