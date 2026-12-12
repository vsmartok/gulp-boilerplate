import gulp from 'gulp';
import { clean } from './gulp/tasks/clean.js';
import { css } from './gulp/tasks/css.js';
import { fonts } from './gulp/tasks/fonts.js';
import { html } from './gulp/tasks/html.js';
import { images } from './gulp/tasks/images.js';
import { js } from './gulp/tasks/js.js';
import { lintCss, lintCssIfEnabled } from './gulp/tasks/lint-css.js';
import { lintJs, lintJsIfEnabled } from './gulp/tasks/lint-js.js';
import { publicFiles } from './gulp/tasks/public.js';
import { serve, watch } from './gulp/tasks/serve.js';
import { sprite } from './gulp/tasks/sprite.js';
import { validate, validateIfEnabled } from './gulp/tasks/validate.js';
import { videos } from './gulp/tasks/videos.js';

// Source linters (each one runs only when enabled in gulp/config.js; prod: always)
const lint = gulp.parallel(lintCssIfEnabled, lintJsIfEnabled);

// Tasks the build consists of. New stages are added here.
const assets = gulp.parallel(html, css, js, fonts, images, videos, sprite, publicFiles);

// npm run dev   - build + BrowserSync + watch
export const dev = gulp.series(clean, lint, assets, validateIfEnabled, serve, watch);

// npm run build - clean production build to hand over (dist/), linted and validated
export const build = gulp.series(clean, lint, assets, validateIfEnabled);

export { clean, css, fonts, html, images, js, lintCss, lintJs, publicFiles as public, sprite, validate, videos };
export default dev;
