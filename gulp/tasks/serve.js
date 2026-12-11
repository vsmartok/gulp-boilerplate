import gulp from 'gulp';
import browserSync from 'browser-sync';
import { config } from '../config.js';
import { paths } from '../paths.js';
import { html } from './html.js';
import { validateIfEnabled } from './validate.js';

const server = browserSync.create();

export function reload(done) {
  server.reload();
  done();
}

export function serve(done) {
  server.init(config.browserSync, done);
}

// Each following stage (css, js, img...) adds its own watcher here
export function watch(done) {
  gulp.watch(paths.html.watch, config.watch, gulp.series(html, validateIfEnabled, reload));
  done();
}
