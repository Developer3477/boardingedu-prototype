import js from '@eslint/js'
import globals from 'globals'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import babelParser from '@babel/eslint-parser'

/**
 * Flat config for a TypeScript 7 + React 19 project.
 *
 * Why Babel parses instead of `typescript-eslint`: that project's parser exports
 * throw on import when the installed TypeScript is 7 (`does not support TS 7.0`),
 * and it is the only version this project builds with. Parsing TS and JSX with
 * Babel's parser keeps ESLint working today; the cost is that `@typescript-eslint`'s
 * rules are unavailable, which is a real loss and a documented follow-up in
 * `docs/test-plan.md` — not something papered over here.
 *
 * What that leaves the linter responsible for is exactly what `tsc` cannot check:
 * React hook correctness, accessibility of JSX, and the classes of runtime bug
 * that type-checking ignores (loose equality, unsafe negation, unreachable code).
 */
export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'public/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        ecmaFeatures: { jsx: true },
        babelOptions: {
          presets: ['@babel/preset-typescript'],
          plugins: ['@babel/plugin-syntax-jsx'],
        },
      },
      globals: { ...globals.browser, ...globals.es2023 },
    },
    plugins: {
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,

      // `tsc` runs with noUnusedLocals/noUnusedParameters, and it understands
      // type-only imports that a syntax-only parser cannot. Two tools reporting
      // the same defect is noise; the compiler's answer is the correct one.
      'no-unused-vars': 'off',

      // Same reasoning for undefined identifiers: `no-undef` sees type
      // annotations as expressions, and the TypeScript checker already fails the
      // build on a name that does not exist. typescript-eslint's own guidance is
      // to disable this rule in TS files.
      'no-undef': 'off',

      // Console output is a decision, not an accident: warnings and errors are
      // allowed (the error boundary reports there), chatter is not.
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'smart'],
      'no-var': 'error',
      'prefer-const': ['error', { destructuring: 'all' }],
    },
  },
  {
    // Node-side code: build scripts, the prerenderer, and config files.
    files: ['scripts/**/*.mjs', 'vite.config.ts', 'vitest.config.ts', 'playwright.config.ts'],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-console': 'off' },
  },
  {
    // Tests and e2e specs run in both worlds.
    files: ['**/*.test.{ts,tsx}', 'e2e/**/*.ts'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
]
