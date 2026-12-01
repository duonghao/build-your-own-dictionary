import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Default to node; DOM tests opt in with `// @vitest-environment happy-dom`.
    environment: "node",
    restoreMocks: true,
    unstubGlobals: true,
    // Type-level tests (`*.test-d.ts`) run through tsc alongside the runtime tests.
    typecheck: {
      enabled: true,
      include: ["src/**/*.test-d.ts"],
      tsconfig: "./tsconfig.json",
    },
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/*.test.ts",
        "src/**/*.test-d.ts",
        "src/utils/test/**",
        "src/standard-schema/**",
      ],
    },
  },
});
