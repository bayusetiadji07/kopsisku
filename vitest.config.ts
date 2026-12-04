import { defineConfig } from 'vitest/config';

// Deliberately separate from vite.config.ts: the app config loads the React and
// Tailwind plugins, which the Node-side rules tests do not need. Vitest picks
// this file over vite.config.ts when both exist.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Rules tests talk to one shared emulator instance and call
    // clearFirestore() between cases, so they must not run concurrently.
    fileParallelism: false,
    pool: 'forks',
    poolOptions: {
      forks: { singleFork: true },
    },
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
