import { unlockVerifiedContent } from "@/lib/commerce/service";
import { readJsonObject, requireString, routeError } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await readJsonObject(request);
    const result = unlockVerifiedContent(
      requireString(body, "verificationToken", 16_384),
    );

    return Response.json({
      ok: true,
      ...result,
    });
  } catch (error) {
    return routeError(error);
  }
}
