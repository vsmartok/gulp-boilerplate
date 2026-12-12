import { config } from '../config.js';
import { paths } from '../paths.js';
import { copyFiles, listFiles } from '../utils/copy-files.js';
import { server } from '../utils/server.js';

const { isProd } = config;

// src/uploads/videos -> dist/uploads/videos, byte for byte (no re-encoding).
// Videos are big, so a file whose copy is already up to date is not copied again: after a
// change in dev only the new or changed file is copied.
async function build() {
  const files = await listFiles(paths.videos.src, config.videos.exclude);
  const { copied, skipped } = await copyFiles(files, paths.videos.src, paths.videos.dest, {
    skipUnchanged: true,
  });

  if (files.length > 0) {
    console.log(`[videos] ${copied} file(s) copied, ${skipped} already up to date`);
  }
}

export async function videos() {
  try {
    await build();
  } catch (err) {
    // Prod: fail the build. Dev: log and keep watch running.
    if (isProd) throw err;
    console.error(`\n[videos] ${err.message}\n`);
    return;
  }

  // Dev: reload the page so new or changed videos show up
  if (server.active) server.reload();
}
