import stylelint from 'stylelint';
import { config } from '../config.js';
import { paths } from '../paths.js';

// Rules live in .stylelintrc.json (project root).
async function run({ failOnError }) {
  const result = await stylelint.lint({ files: paths.css.watch, formatter: 'string' });

  if (!result.report) return;
  console.error(result.report);

  // Prod: bad styles must not be handed over. Dev: just report them.
  if (result.errored && failOnError) {
    throw new Error('Stylelint failed, see the report above');
  }
}

// `gulp lintCss`: always runs, fails on errors
export function lintCss() {
  return run({ failOnError: true });
}

// Used by build/dev: respects config.css.lint.enabled; only prod fails the build
export function lintCssIfEnabled() {
  if (!config.css.lint.enabled) return Promise.resolve();
  return run({ failOnError: config.isProd });
}
