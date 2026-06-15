import type { CommerceReceipt } from "@/lib/commerce/types";

export function projectHcsProof(
  receipt: Omit<CommerceReceipt, "hcsProof">,
  topicId?: string,
): CommerceReceipt["hcsProof"] {
  if (!topicId) {
    return {
      status: "not_configured",
      topicId: null,
      message:
        "Local receipt issued. HCS anchoring is optional and not configured.",
    };
  }

  return {
    status: "manual_signer_required",
    topicId,
    message:
      "Proof is ready for HCS, but submission requires an external signer. This demo never holds payer or operator keys.",
  };
}
