import js from '@eslint/js';
import globals from 'globals';

// Lints the browser sources in src/js (the build tooling in gulp/ is not covered).
export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  {
    files: ['src/js/**/*.js'],
    ...js.configs.recommended,
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
    },
  },
];
