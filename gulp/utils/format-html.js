import { Transform } from 'node:stream';
import { format } from 'prettier';
import { isProd } from '../config.js';

// Gulp transform: formats rendered HTML with Prettier.
// Prod: a formatting error fails the build (it usually means broken markup).
// Dev: log the error and pass the page through unformatted, so watch keeps running.
export function formatHtml(options) {
  return new Transform({
    objectMode: true,
    async transform(file, _encoding, callback) {
      if (file.isNull()) return callback(null, file);
      if (file.isStream()) return callback(new Error('Streaming is not supported'));

      try {
        const formatted = await format(file.contents.toString('utf8'), options);
        file.contents = Buffer.from(formatted, 'utf8');
        callback(null, file);
      } catch (err) {
        if (isProd) return callback(err);
        console.error(`[html:format] ${file.relative}:\n${err.message}`);
        callback(null, file);
      }
    },
  });
}
