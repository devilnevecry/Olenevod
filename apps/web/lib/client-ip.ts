/**
 * Client IP for rate-limit keys.
 * x-forwarded-for is client-controlled unless a trusted proxy sets it,
 * so it is honored only when TRUST_PROXY=true. Otherwise all callers
 * share the "local" bucket (correct for direct local dev; behind a real
 * reverse proxy set TRUST_PROXY=true).
 */
export function getClientIp(req: Request): string {
  if (process.env.TRUST_PROXY === "true") {
    const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (forwarded) return forwarded;
  }
  return "local";
}
