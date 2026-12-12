import { ESLint } from 'eslint';
import { config } from '../config.js';
import { paths } from '../paths.js';

// Rules live in eslint.config.js (project root).
async function run({ failOnError }) {
  const eslint = new ESLint({ errorOnUnmatchedPattern: false });
  const results = await eslint.lintFiles(paths.js.watch);

  const formatter = await eslint.loadFormatter('stylish');
  const report = await formatter.format(results);
  if (report) console.error(report);

  // Prod: broken scripts must not be handed over. Dev: just report them.
  const errorCount = results.reduce((sum, r) => sum + r.errorCount, 0);
  if (errorCount > 0 && failOnError) {
    throw new Error(`ESLint failed: ${errorCount} error(s), see the report above`);
  }
}

// `gulp lintJs`: always runs, fails on errors
export function lintJs() {
  return run({ failOnError: true });
}

// Used by build/dev: respects config.js.lint.enabled; only prod fails the build
export function lintJsIfEnabled() {
  if (!config.js.lint.enabled) return Promise.resolve();
  return run({ failOnError: config.isProd });
}
