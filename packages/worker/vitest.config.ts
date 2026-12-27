import { fileURLToPath, URL } from 'node:url';

import { defineConfig } from 'vitest/config';

const ici = (c: string) => fileURLToPath(new URL(c, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@teamtom/engine': ici('../engine/src/index.ts'),
      '@teamtom/server': ici('../server/src/lib.ts'),
    },
  },
  test: { globals: true },
});
