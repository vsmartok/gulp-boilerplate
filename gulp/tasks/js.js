import path from 'node:path';
import { glob } from 'node:fs/promises';
import * as esbuild from 'esbuild';
import browserslistToEsbuild from 'browserslist-to-esbuild';
import { config } from '../config.js';
import { paths } from '../paths.js';
import { server } from '../utils/server.js';

const { isProd } = config;

// Bundle each entry (with its imports and npm packages) into dist/assets/js
export async function js() {
  const entryPoints = [];
  for await (const file of glob(paths.js.entries)) entryPoints.push(path.resolve(file));

  if (entryPoints.length === 0) {
    console.warn(`[js] No entry points found in ${paths.js.entries}`);
    return;
  }

  try {
    await esbuild.build({
      entryPoints,
      outdir: paths.js.dest,
      // main.js -> main.js (dev) / main.min.js (prod)
      entryNames: config.js.minify ? '[name].min' : '[name]',
      bundle: true,
      format: config.js.format,
      target: browserslistToEsbuild(),
      minify: config.js.minify,
      sourcemap: config.js.sourcemaps ? 'linked' : false,
      legalComments: config.js.minify ? 'none' : 'inline',
      logLevel: 'silent', // errors are printed below, in a readable format
    });
  } catch (err) {
    // Prod: fail the build. Dev: log and keep watch running.
    if (isProd) throw err;

    const messages = err.errors?.length
      ? await esbuild.formatMessages(err.errors, { kind: 'error', color: false })
      : [err.message];
    console.error(`\n[js]\n${messages.join('\n')}`);
    return;
  }

  // Dev: JS cannot be injected into a running page, so reload it
  if (server.active && config.js.reload) server.reload();
}
