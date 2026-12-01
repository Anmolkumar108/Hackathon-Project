import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    fileParallelism: false,
    testTimeout: 20000,
    globalSetup: ["./tests/globalSetup.ts"],
    env: {
      NODE_ENV: "test",
      DATABASE_URL: "file:./test.db",
      JWT_ACCESS_SECRET: "test-access-secret-key-min-32-chars-long",
      JWT_REFRESH_SECRET: "test-refresh-secret-key-min-32-chars-long",
      WEBHOOK_SECRET: "test-webhook-secret-key",
      FREE_SHIPPING_THRESHOLD_CENTS: "99900",
      FLAT_SHIPPING_CENTS: "9900",
      TAX_RATE_BPS: "1800",
    },
  },
});