import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import gulp from 'gulp';
import gulpSass from 'gulp-sass';
import postcss from 'gulp-postcss';
import autoprefixer from 'autoprefixer';
import cssnano from 'cssnano';
import * as dartSass from 'sass';
import { config } from '../config.js';
import { paths } from '../paths.js';
import { server } from '../utils/server.js';

const sass = gulpSass(dartSass);
const { isProd } = config;

// style.css -> style.min.css (map files are left alone)
function renameToMin() {
  return new Transform({
    objectMode: true,
    transform(file, _encoding, callback) {
      if (file.extname === '.css') file.extname = '.min.css';
      callback(null, file);
    },
  });
}

// Sass -> Autoprefixer (+ cssnano in prod) -> dist/assets/css
export async function css() {
  const plugins = [autoprefixer()];
  if (config.css.minify) plugins.push(cssnano());

  const { sourcemaps } = config.css;

  try {
    await pipeline(
      gulp.src(paths.css.entries, { sourcemaps }),
      sass.sync(config.css.sass),
      postcss(plugins),
      ...(config.css.minify ? [renameToMin()] : []),
      gulp.dest(paths.css.dest, { sourcemaps: sourcemaps ? '.' : false }),
    );
  } catch (err) {
    // Prod: fail the build. Dev: log and keep watch running.
    if (isProd) throw err;
    console.error(`\n[css] ${err.messageFormatted ?? err.message}\n`);
    return;
  }

  // Dev: inject the new styles into the open page without a reload
  if (server.active) server.reload('*.css');
}
