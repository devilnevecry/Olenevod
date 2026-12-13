import { test, expect } from "@playwright/test";

test("production CSP header has no unsafe-eval and allows Metrika domains", async ({ request }) => {
  const res = await request.get("/");
  const csp = res.headers()["content-security-policy"] ?? "";
  expect(csp).toContain("default-src 'self'");
  expect(csp).not.toContain("unsafe-eval");
  expect(csp).toContain("https://mc.yandex.ru");
});

test("health endpoint is minimal (no counters)", async ({ request }) => {
  const res = await request.get("/api/health");
  const body = await res.json();
  expect(body).toEqual({ ok: true, service: "web" });
});
