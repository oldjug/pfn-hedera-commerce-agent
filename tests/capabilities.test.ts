import { describe, expect, it } from "vitest";

import { HEDERA_CAPABILITIES } from "../src/lib/hedera/capabilities";

describe("Hedera capability disclosure", () => {
  it("does not claim live HCS submission or x402 settlement", () => {
    expect(HEDERA_CAPABILITIES).toMatchObject({
      agentKit: {
        status: "included",
      },
      paymentPath: {
        status: "active",
      },
      hcsProof: {
        status: "manual_signer_required",
      },
      x402: {
        status: "documented_future_path",
      },
    });
  });
});
