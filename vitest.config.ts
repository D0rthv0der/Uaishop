import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.integration.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["src/**/*.integration.test.ts"],
          setupFiles: ["./src/test/next-mocks.ts"],
          fileParallelism: false,
          maxWorkers: 1,
          pool: "forks",
          poolOptions: {
            forks: {
              singleFork: true,
            },
          },
          sequence: {
            concurrent: false,
          },
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      all: true,
      include: ["src/lib/**/*.ts", "src/app/actions/**/*.ts"],
      exclude: [
        "src/lib/prisma.ts",
        "src/lib/auth.ts",
        "src/lib/mailer.ts",
        "src/lib/storage.ts",
        "src/lib/geo.ts",
        "src/lib/passwordReset.ts",
        "src/lib/priceMonitor.ts",
        "src/lib/priceMonitorScheduler.ts",
        "src/lib/compressImage.ts",
        "src/lib/publishClient.ts",
        "src/lib/appSecret.ts",
        "src/lib/textGuard.ts",
        "src/lib/requestGuard.ts",
        "src/lib/securityEvent.ts",
        "src/lib/securityHeaders.ts",
        "src/lib/adminAccess.ts",
      ],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(root, "src"),
    },
  },
});
