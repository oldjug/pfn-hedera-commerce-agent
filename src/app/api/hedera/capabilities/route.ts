import { HEDERA_CAPABILITIES } from "@/lib/hedera/capabilities";

export const dynamic = "force-static";

export function GET() {
  return Response.json(HEDERA_CAPABILITIES);
}
