import { defineConfig } from "vitest/config";

// Testes unitários só da simulação (Node, sem WebGL).
export default defineConfig({
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
