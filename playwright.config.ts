import { defineConfig, devices } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/** Resolve a Chromium executable: env override, Playwright's own install, or any local ms-playwright build. */
function findChromiumExe(): string | undefined {
  if (process.env.PW_CHROMIUM_PATH && fs.existsSync(process.env.PW_CHROMIUM_PATH)) return process.env.PW_CHROMIUM_PATH;
  const root = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "ms-playwright") : "";
  if (!root || !fs.existsSync(root)) return undefined;
  const preferred = [
    path.join(root, "chromium_headless_shell-1181", "chrome-win", "headless_shell.exe"),
    path.join(root, "chromium-1181", "chrome-win", "chrome.exe")
  ];
  for (const p of preferred) if (fs.existsSync(p)) return p;
  const dirs = fs.readdirSync(root)
    .filter((d) => d.startsWith("chromium-") || d.startsWith("chromium_headless_shell-"))
    .sort()
    .reverse();
  for (const d of dirs) {
    for (const sub of ["chrome-win64", "chrome-win", "chrome-linux", "chrome-mac"]) {
      for (const exe of ["chrome.exe", "headless_shell.exe", "chrome"]) {
        const candidate = path.join(root, d, sub, exe);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return undefined;
}

const executablePath = findChromiumExe();

export default defineConfig({
  testDir: "./e2e",
  timeout: 60000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3100",
    trace: "retain-on-failure",
    ...(executablePath ? { launchOptions: { executablePath } } : {})
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } }
  ],
  webServer: {
    command: "npm run start -w @venison/web -- -p 3100",
    url: "http://localhost:3100/api/health",
    reuseExistingServer: true,
    timeout: 120000,
    env: { DEV_CONFIRM_ENABLED: "true" }
  }
});
