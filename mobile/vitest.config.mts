import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// The same aliases as tsconfig.json, for tests of code that shares things with the web site.
export default defineConfig({
  resolve: { alias: [{ find: /^@lib\//, replacement: `${at('../src/lib')}/` }, { find: /^@\//, replacement: `${at('.')}/` }] },
});
