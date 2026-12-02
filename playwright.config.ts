import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  projects: [
    { name: "foundation", testMatch: /foundation\.spec\.ts/ },
    { name: "commercial", testMatch: /commercial\.spec\.ts/, dependencies: ["foundation"] },
    { name: "productivity", testMatch: /productivity\.spec\.ts/, dependencies: ["commercial"] },
    { name: "clients", testMatch: /clients\.spec\.ts/, dependencies: ["productivity"] },
    { name: "intelligence", testMatch: /intelligence\.spec\.ts/, dependencies: ["clients"] },
  ],
  use: {
    actionTimeout: 15_000,
    baseURL: "http://localhost:3100",
    viewport: { width: 1440, height: 1000 },
    launchOptions: existsSync(edge) ? { executablePath: edge } : {},
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npx tsx scripts/e2e-server.ts",
    url: "http://localhost:3100/api/health",
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
