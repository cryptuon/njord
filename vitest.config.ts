import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Resolve workspace packages to source so tests do not depend on a prior `pnpm build`.
    alias: {
      "@njord/sdk": fileURLToPath(new URL("./packages/sdk/src/index.ts", import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: "node",
    // @njord/react hooks need a DOM (window/localStorage).
    environmentMatchGlobs: [["packages/react/**", "jsdom"]],
    include: ["packages/*/src/**/*.test.ts", "packages/*/src/**/*.test.tsx"],
    exclude: ["**/node_modules/**", "**/dist/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: ["**/node_modules/**", "**/dist/**", "**/*.test.ts", "**/*.test.tsx", "**/index.ts"],
    },
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
