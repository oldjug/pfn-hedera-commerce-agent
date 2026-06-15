import {
  createCommerceOrder,
  getCommerceConfig,
  issueOrderToken,
  issueVerificationToken,
  readOrderToken,
  readVerificationToken,
} from "./orders";
import { getStoreManagerStarterPack } from "./gatedContent";
import { createCommerceReceipt } from "./receipt";
import { verifyHederaPayment } from "@/lib/hedera/verifyPayment";

export function createPaymentRequest() {
  const config = getCommerceConfig();
  const order = createCommerceOrder(config);

  return {
    order,
    orderToken: issueOrderToken(order, config.signingSecret),
    paymentInstructions: {
      network: "Hedera testnet",
      asset: "HBAR",
      recipientAccountId: order.recipientAccountId,
      amountHbar: order.amountHbar,
      memo: order.memo,
      note: "Send from a wallet you control. The demo never receives keys or signs for you.",
    },
  };
}

export async function verifyPaymentRequest(
  orderToken: string,
  transactionId: string,
) {
  const config = getCommerceConfig();
  const order = readOrderToken(orderToken, config.signingSecret);
  const proof = await verifyHederaPayment(order, transactionId, config);

  return {
    order,
    proof,
    verificationToken: issueVerificationToken(
      order,
      proof,
      config.signingSecret,
    ),
  };
}

export function unlockVerifiedContent(verificationToken: string) {
  const config = getCommerceConfig();
  const { order, proof } = readVerificationToken(
    verificationToken,
    config.signingSecret,
  );

  return {
    order,
    proof,
    content: getStoreManagerStarterPack(),
    receipt: createCommerceReceipt(order, proof, {
      topicId: config.proofTopicId,
    }),
  };
}
