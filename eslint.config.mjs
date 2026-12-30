import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['build/**', 'dist/**', 'template/**']),
  js.configs.recommended,
  {
    rules: { 'no-unused-vars': ['error', { args: 'none' }] },
    languageOptions: { globals: globals.node }
  },
  { files: ['**/*.js'], languageOptions: { sourceType: 'commonjs' } },
  {
    files: ['src/*/*.js', 'docs/site/*.js'],
    ignores: ['src/*/index*.js'],
    languageOptions: { ecmaVersion: 5, sourceType: 'script', globals: { ...globals.browser, angular: false } }
  },
  {
    files: ['src/*/index*.js', 'index.js'],
    languageOptions: { ecmaVersion: 5, globals: { angular: false } }
  },
  {
    files: ['src/*/docs/*.js', 'src/*/test/*.js', 'test/helpers.js'],
    // The original specs use undeclared variables
    rules: { 'no-unused-vars': 'off', 'no-undef': 'off', 'no-useless-assignment': 'off' },
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.browser, ...globals.jasmine, angular: false, inject: false, module: false, $: false }
    }
  },
  { files: ['test/e2e/*.js'], languageOptions: { globals: { ...globals.node, ...globals.browser, angular: false } } }
]);
