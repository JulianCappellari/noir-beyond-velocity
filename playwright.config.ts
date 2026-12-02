import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  retries: 1,
  workers: 2,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3100", channel: "chrome", launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } },
  webServer: { command: "npx serve out -l 3100 -n", url: "http://localhost:3100", reuseExistingServer: true, timeout: 30_000 },
});
