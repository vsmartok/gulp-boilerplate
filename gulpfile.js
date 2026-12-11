import gulp from 'gulp';
import { clean } from './gulp/tasks/clean.js';
import { html } from './gulp/tasks/html.js';
import { serve, watch } from './gulp/tasks/serve.js';
import { validate, validateIfEnabled } from './gulp/tasks/validate.js';

// Tasks the build consists of. New stages (css, js, img) are added here.
const assets = gulp.parallel(html);

// npm run dev   - build + BrowserSync + watch
export const dev = gulp.series(clean, assets, validateIfEnabled, serve, watch);

// npm run build - clean production build to hand over (dist/), validated
export const build = gulp.series(clean, assets, validateIfEnabled);

export { clean, html, validate };
export default dev;
