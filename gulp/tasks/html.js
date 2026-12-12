import path from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import gulp from 'gulp';
import htmlmin from 'gulp-html-minifier-terser';
import nunjucks from 'nunjucks';
import { config } from '../config.js';
import { paths } from '../paths.js';
import { renderErrorOverlay } from '../utils/error-overlay.js';
import { formatHtml } from '../utils/format-html.js';
import { loadData } from '../utils/load-data.js';

const { isProd, isDev } = config;

// Gulp transform: renders each page with Nunjucks.
// Templates and JSON data are re-read on every run, so watch always sees fresh files.
function renderNunjucks() {
  const rootDir = path.resolve(paths.html.root);
  const env = new nunjucks.Environment(
    new nunjucks.FileSystemLoader(rootDir, { noCache: isDev }),
    { autoescape: true, trimBlocks: true, lstripBlocks: true },
  );

  for (const [key, value] of Object.entries(config.html.globals)) env.addGlobal(key, value);

  const { data, errors: dataErrors } = loadData(paths.html.dataDir);
  for (const [key, value] of Object.entries(data)) env.addGlobal(key, value);

  // Dev only: replace the page with an error overlay instead of failing the task
  const showOverlay = (file, overlay) => {
    file.contents = Buffer.from(renderErrorOverlay(overlay), 'utf8');
    file.extname = '.html';
  };

  return new Transform({
    objectMode: true,
    transform(file, _encoding, callback) {
      if (file.isNull()) return callback(null, file);
      if (file.isStream()) return callback(new Error('Streaming is not supported'));

      if (dataErrors.length > 0) {
        showOverlay(file, {
          title: 'JSON data error',
          source: dataErrors.map((e) => `${paths.html.dataDir}/${e.file}`).join(', '),
          message: dataErrors.map((e) => `${e.file}: ${e.message}`).join('\n\n'),
        });
        return callback(null, file);
      }

      const templateName = path.relative(rootDir, file.path).split(path.sep).join('/');

      // Path from the page to the site root, so assets and links work at any depth:
      // index.njk -> "", blog/post.njk -> "../", blog/2025/post.njk -> "../../"
      // (file.relative is relative to src/html/pages, the base given to gulp.src)
      const root = '../'.repeat(file.relative.split(path.sep).length - 1);

      try {
        file.contents = Buffer.from(env.render(templateName, { root }), 'utf8');
        file.extname = '.html';
        callback(null, file);
      } catch (err) {
        // Prod: fail the build so broken markup is never handed over
        if (isProd) return callback(err);

        console.error(`[html] Error rendering ${templateName}:\n${err.message}`);
        showOverlay(file, {
          title: 'Nunjucks render error',
          source: `${paths.html.root}/${templateName}`,
          message: err.message,
        });
        callback(null, file);
      }
    },
  });
}

export function html() {
  const minify = isProd && config.html.minify;
  const format = config.html.format.enabled && !minify;

  return pipeline(
    gulp.src(paths.html.pages, { base: paths.html.pagesBase }),
    renderNunjucks(),
    ...(format ? [formatHtml(config.html.format.options)] : []),
    ...(minify ? [htmlmin(config.html.htmlmin)] : []),
    gulp.dest(paths.html.dest),
  );
}
