import gulp from 'gulp';
import { config } from '../config.js';
import { paths } from '../paths.js';
import { server } from '../utils/server.js';
import { css } from './css.js';
import { fonts } from './fonts.js';
import { html } from './html.js';
import { images } from './images.js';
import { js } from './js.js';
import { lintCssIfEnabled } from './lint-css.js';
import { lintJsIfEnabled } from './lint-js.js';
import { publicFiles } from './public.js';
import { sprite } from './sprite.js';
import { validateIfEnabled } from './validate.js';
import { videos } from './videos.js';

export function reload(done) {
  server.reload();
  done();
}

export function serve(done) {
  server.init(config.browserSync, done);
}

// Each following stage adds its own watcher here
export function watch(done) {
  gulp.watch(paths.html.watch, config.watch, gulp.series(html, validateIfEnabled, reload));
  // The css task injects the new styles itself, no page reload
  gulp.watch(paths.css.watch, config.watch, gulp.series(lintCssIfEnabled, css));
  // The js task reloads the page itself (see config.js.reload)
  gulp.watch(paths.js.watch, config.watch, gulp.series(lintJsIfEnabled, js));
  // The fonts task reloads the page itself
  gulp.watch(paths.fonts.watch, config.watch, fonts);
  // The images task reloads the page itself (converted images come from the cache)
  gulp.watch(paths.imagesWatch, config.watch, images);
  // The videos task reloads the page itself, and copies only the new or changed files
  gulp.watch(paths.videos.watch, config.watch, videos);
  // The sprite task reloads the page itself
  gulp.watch(paths.sprite.watch, config.watch, sprite);
  // The public task reloads the page itself
  gulp.watch(paths.public.watch, config.watch, publicFiles);
  done();
}
