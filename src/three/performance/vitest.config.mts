import { defineConfig } from 'vitest/config';

// MIG-007-I: unit tests of the performance/loader modules (the main suite only includes tests/**).
// Run: npx vitest run -c src/three/performance/vitest.config.mts
export default defineConfig({
  test: { environment: 'node', globals: true, root: '.', include: ['src/three/performance/**/*.test.ts'] },
});
