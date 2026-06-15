import { createPaymentRequest } from "@/lib/commerce/service";
import { routeError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST() {
  try {
    return Response.json({
      ok: true,
      ...createPaymentRequest(),
    });
  } catch (error) {
    return routeError(error);
  }
}
