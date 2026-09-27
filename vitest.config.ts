import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/lib/**/*.ts"],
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
      ],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(root, "src"),
    },
  },
});
