import { describe, expect, it, vi } from "vitest";

import { createCommerceOrder } from "../src/lib/commerce/orders";
import {
  PaymentVerificationError,
  verifyHederaPayment,
} from "../src/lib/hedera/verifyPayment";

const config = {
  recipientAccountId: "0.0.1234",
  amountHbar: "1",
  mirrorNodeUrl: "https://testnet.mirrornode.hedera.com",
  signingSecret: "test-secret-that-is-more-than-32-characters",
};
const order = createCommerceOrder(
  config,
  new Date("2026-06-14T12:00:00.000Z"),
);

function mirrorResponse(overrides: Record<string, unknown> = {}) {
  return {
    transactions: [
      {
        transaction_id: "0.0.999@1700000000.123456789",
        consensus_timestamp: "1700000001.000000001",
        result: "SUCCESS",
        name: "CRYPTOTRANSFER",
        memo_base64: Buffer.from(order.memo).toString("base64"),
        transfers: [
          { account: "0.0.999", amount: -100_100_000 },
          { account: order.recipientAccountId, amount: 100_000_000 },
        ],
        ...overrides,
      },
    ],
  };
}

describe("Hedera mirror-node payment verification", () => {
  it("verifies success, recipient, amount, and memo", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mirrorResponse()), {
        status: 200,
      }),
    );

    const proof = await verifyHederaPayment(
      order,
      "0.0.999@1700000000.123456789",
      config,
      {
        fetcher,
        now: new Date("2026-06-14T12:05:00.000Z"),
      },
    );

    expect(proof.checks.every((check) => check.passed)).toBe(true);
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/transactions/"),
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("fails closed when the order memo does not match", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify(
          mirrorResponse({
            memo_base64: Buffer.from("different-order").toString("base64"),
          }),
        ),
        { status: 200 },
      ),
    );

    await expect(
      verifyHederaPayment(
        order,
        "0.0.999@1700000000.123456789",
        config,
        { fetcher },
      ),
    ).rejects.toMatchObject({
      name: "PaymentVerificationError",
      checks: expect.arrayContaining([
        expect.objectContaining({ key: "memo", passed: false }),
      ]),
    } satisfies Partial<PaymentVerificationError>);
  });

  it("makes invisible memo differences visible without loosening exact matching", async () => {
    const observedMemo = `${order.memo}\r\n`;
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify(
          mirrorResponse({
            memo_base64: Buffer.from(observedMemo).toString("base64"),
          }),
        ),
        { status: 200 },
      ),
    );

    try {
      await verifyHederaPayment(
        order,
        "0.0.999@1700000000.123456789",
        config,
        { fetcher },
      );
      throw new Error("Expected memo verification to fail.");
    } catch (error) {
      expect(error).toBeInstanceOf(PaymentVerificationError);
      const memoCheck = (error as PaymentVerificationError).checks.find(
        (check) => check.key === "memo",
      );

      expect(memoCheck).toMatchObject({
        passed: false,
        expected: `${JSON.stringify(order.memo)} (${Buffer.byteLength(order.memo, "utf8")} UTF-8 bytes)`,
        observed: `${JSON.stringify(observedMemo)} (${Buffer.byteLength(observedMemo, "utf8")} UTF-8 bytes)`,
      });
      expect(memoCheck?.observed).toContain("\\r\\n");
    }
  });

  it("fails closed when the recipient receives too little", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify(
          mirrorResponse({
            transfers: [
              { account: "0.0.999", amount: -50_100_000 },
              { account: order.recipientAccountId, amount: 50_000_000 },
            ],
          }),
        ),
        { status: 200 },
      ),
    );

    await expect(
      verifyHederaPayment(
        order,
        "0.0.999@1700000000.123456789",
        config,
        { fetcher },
      ),
    ).rejects.toMatchObject({
      checks: expect.arrayContaining([
        expect.objectContaining({ key: "amount", passed: false }),
      ]),
    });
  });
});
