import { defineConfig } from 'vitest/config';

// Security-rules tests. They need the database emulator: run with `npm run test:rules`.
export default defineConfig({
  test: { include: ['tests/**/*.test.ts'], environment: 'node', globals: true },
});
