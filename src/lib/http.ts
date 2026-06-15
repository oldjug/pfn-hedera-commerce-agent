export async function readJsonObject(request: Request) {
  const body = (await request.json()) as unknown;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Request body must be a JSON object.");
  }

  return body as Record<string, unknown>;
}

export function requireString(
  body: Record<string, unknown>,
  key: string,
  maxLength = 4096,
) {
  const value = body[key];

  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${key} is required.`);
  }

  if (value.length > maxLength) {
    throw new Error(`${key} is too long.`);
  }

  return value.trim();
}

export function routeError(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Unexpected request failure.";
  const isConfigurationError =
    message.startsWith("Set HEDERA_") ||
    message.startsWith("Set ORDER_SIGNING_SECRET");

  return Response.json(
    {
      ok: false,
      error: message,
    },
    {
      status: isConfigurationError ? 503 : 400,
    },
  );
}
