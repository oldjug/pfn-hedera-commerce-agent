import { describe, expect, it } from "vitest";

import {
  classifyAgentIntent,
  HEDERA_COMMERCE_AGENT_PROFILE,
} from "../src/lib/hedera/agent";

describe("commerce agent", () => {
  it("uses a non-custodial return-bytes posture", () => {
    expect(HEDERA_COMMERCE_AGENT_PROFILE).toMatchObject({
      network: "testnet",
      mode: "returnBytes",
      custody: false,
    });
  });

  it("routes payment, verification, and unlock requests", () => {
    expect(classifyAgentIntent("I want the starter pack")).toBe(
      "create_payment_request",
    );
    expect(classifyAgentIntent("Verify this transaction")).toBe(
      "verify_payment",
    );
    expect(classifyAgentIntent("Unlock my delivery")).toBe("unlock_content");
  });
});
