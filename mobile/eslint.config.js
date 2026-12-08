// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'ios/*', 'android/*', '.expo/*', 'engine/stockfish-js.generated.ts'],
  },
  {
    rules: {
      // An apostrophe in React Native <Text> is just text; the rule guards HTML entities.
      'react/no-unescaped-entities': 'off',
      // `require()` is how React Native bundles binary assets (the Stockfish .wasm files).
      '@typescript-eslint/no-require-imports': ['error', { allow: ['\\.(wasm|png|jpg)$'] }],
      // React Compiler diagnostics. The compiler isn't enabled (no `experiments.reactCompiler`
      // in app.json), so these are advice for now; make them errors when it is turned on.
      'react-hooks/purity': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
    },
  },
]);
