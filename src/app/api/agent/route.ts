import {
  createPaymentRequest,
  unlockVerifiedContent,
  verifyPaymentRequest,
} from "@/lib/commerce/service";
import {
  classifyAgentIntent,
  HEDERA_COMMERCE_AGENT_PROFILE,
} from "@/lib/hedera/agent";
import { readJsonObject, requireString, routeError } from "@/lib/http";
import { PaymentVerificationError } from "@/lib/hedera/verifyPayment";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await readJsonObject(request);
    const message = requireString(body, "message", 1000);
    const intent = classifyAgentIntent(message);

    if (intent === "create_payment_request") {
      return Response.json({
        ok: true,
        step: "payment_request",
        agent: HEDERA_COMMERCE_AGENT_PROFILE,
        ...createPaymentRequest(),
      });
    }

    if (intent === "verify_payment") {
      const result = await verifyPaymentRequest(
        requireString(body, "orderToken", 16_384),
        requireString(body, "transactionId", 200),
      );

      return Response.json({
        ok: true,
        step: "payment_verified",
        agent: HEDERA_COMMERCE_AGENT_PROFILE,
        ...result,
      });
    }

    return Response.json({
      ok: true,
      step: "content_unlocked",
      agent: HEDERA_COMMERCE_AGENT_PROFILE,
      ...unlockVerifiedContent(
        requireString(body, "verificationToken", 16_384),
      ),
    });
  } catch (error) {
    if (error instanceof PaymentVerificationError) {
      return Response.json(
        {
          ok: false,
          error: error.message,
          checks: error.checks,
        },
        {
          status: 422,
        },
      );
    }

    return routeError(error);
  }
}
