import gulp from 'gulp';
import { clean } from './gulp/tasks/clean.js';
import { css } from './gulp/tasks/css.js';
import { html } from './gulp/tasks/html.js';
import { lintCss, lintCssIfEnabled } from './gulp/tasks/lint-css.js';
import { serve, watch } from './gulp/tasks/serve.js';
import { validate, validateIfEnabled } from './gulp/tasks/validate.js';

// Tasks the build consists of. New stages (js, img) are added here.
const assets = gulp.parallel(html, css);

// npm run dev   - build + BrowserSync + watch
export const dev = gulp.series(clean, lintCssIfEnabled, assets, validateIfEnabled, serve, watch);

// npm run build - clean production build to hand over (dist/), linted and validated
export const build = gulp.series(clean, lintCssIfEnabled, assets, validateIfEnabled);

export { clean, css, html, lintCss, validate };
export default dev;
