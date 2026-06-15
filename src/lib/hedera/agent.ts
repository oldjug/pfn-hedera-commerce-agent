import { AgentMode } from "@hashgraph/hedera-agent-kit";

export const HEDERA_COMMERCE_AGENT_PROFILE = {
  name: "Pro File Commerce Unlock Agent",
  network: "testnet",
  mode: AgentMode.RETURN_BYTES,
  custody: false,
  responsibilities: [
    "create_payment_request",
    "verify_mirror_node_payment_proof",
    "unlock_digital_content",
    "issue_local_service_receipt",
  ],
} as const;

export type AgentIntent =
  | "create_payment_request"
  | "verify_payment"
  | "unlock_content";

export function classifyAgentIntent(message: string): AgentIntent {
  const normalized = message.toLowerCase();

  if (normalized.includes("unlock") || normalized.includes("deliver")) {
    return "unlock_content";
  }

  if (
    normalized.includes("verify") ||
    normalized.includes("paid") ||
    normalized.includes("transaction")
  ) {
    return "verify_payment";
  }

  return "create_payment_request";
}
