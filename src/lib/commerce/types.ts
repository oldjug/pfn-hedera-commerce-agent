export type CommerceProduct = {
  id: string;
  name: string;
  description: string;
};

export type CommerceOrder = {
  orderId: string;
  product: CommerceProduct;
  network: "testnet";
  recipientAccountId: string;
  amountHbar: string;
  expectedTinybars: string;
  memo: string;
  createdAt: string;
  expiresAt: string;
};

export type VerificationCheck = {
  key: "status" | "recipient" | "amount" | "memo";
  label: string;
  passed: boolean;
  expected: string;
  observed: string;
};

export type PaymentProof = {
  transactionId: string;
  consensusTimestamp: string;
  mirrorNodeUrl: string;
  verifiedAt: string;
  checks: VerificationCheck[];
};

export type GatedContent = {
  title: string;
  description: string;
  modules: Array<{
    title: string;
    summary: string;
  }>;
  nextAction: string;
};

export type CommerceReceipt = {
  receiptId: string;
  orderId: string;
  productName: string;
  network: "testnet";
  recipientAccountId: string;
  amountHbar: string;
  transactionId: string;
  consensusTimestamp: string;
  issuedAt: string;
  proofHash: string;
  hcsProof: {
    status: "not_configured" | "manual_signer_required";
    topicId: string | null;
    message: string;
  };
};

export type AgentStep =
  | "payment_request"
  | "payment_verified"
  | "content_unlocked";
