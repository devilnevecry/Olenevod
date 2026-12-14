import { describe, expect, it } from "vitest";
import { buildCsp } from "../next.config";

describe("Content-Security-Policy (P0-1, P2-14)", () => {
  it("development allows unsafe-eval (React dev/HMR hydration)", () => {
    expect(buildCsp("development")).toContain("'unsafe-eval'");
  });
  it("production forbids unsafe-eval", () => {
    const csp = buildCsp("production");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("'self'");
  });
  it("allows Yandex Metrika domains (script loads only after consent + configured id)", () => {
    const csp = buildCsp("production");
    expect(csp).toContain("https://mc.yandex.ru");
    expect(csp).toContain("https://mc.yandex.com");
  });
  it("allows Google Analytics/GTM domains (script loads only after consent + configured id)", () => {
    const csp = buildCsp("production");
    expect(csp).toContain("https://www.googletagmanager.com");
    expect(csp).toContain("https://www.google-analytics.com");
  });
});
