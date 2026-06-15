import { verifyPaymentRequest } from "@/lib/commerce/service";
import { readJsonObject, requireString, routeError } from "@/lib/http";
import { PaymentVerificationError } from "@/lib/hedera/verifyPayment";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await readJsonObject(request);
    const result = await verifyPaymentRequest(
      requireString(body, "orderToken", 16_384),
      requireString(body, "transactionId", 200),
    );

    return Response.json({
      ok: true,
      ...result,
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
