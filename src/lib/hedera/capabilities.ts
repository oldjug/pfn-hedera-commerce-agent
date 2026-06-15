export const HEDERA_CAPABILITIES = {
  agentKit: {
    status: "included",
    detail: "Hedera Agent Kit v4 with RETURN_BYTES no-custody posture.",
  },
  paymentPath: {
    status: "active",
    detail:
      "HBAR payment request verified through the Hedera testnet mirror node.",
  },
  hcsProof: {
    status: "manual_signer_required",
    detail:
      "Receipt proof can be projected for HCS, but this demo does not hold an operator key or submit automatically.",
  },
  x402: {
    status: "documented_future_path",
    detail:
      "The current demo does not perform HTTP 402 facilitator verification or settlement.",
  },
} as const;
