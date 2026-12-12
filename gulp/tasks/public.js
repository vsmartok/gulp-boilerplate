import path from 'node:path';
import { copyFile, glob, mkdir, readdir } from 'node:fs/promises';
import { config } from '../config.js';
import { paths } from '../paths.js';
import { server } from '../utils/server.js';

const { isProd } = config;

// Output paths (relative to dist, with "/") that other tasks own, so a file in src/public
// must not land there: the built assets and the content images
function reservedFolders() {
  const folders = [paths.assets, ...paths.images.map((dir) => dir.dest)];
  return folders.map((folder) => path.relative(paths.dist, folder).split(path.sep).join('/'));
}

// Output names of the pages (pages/blog/post.njk -> blog/post.html)
async function pageOutputs() {
  const outputs = new Set();
  for await (const file of glob(paths.html.pages)) {
    const rel = path.relative(paths.html.pagesBase, file);
    outputs.add(rel.replace(/\.[^.]+$/, '.html').split(path.sep).join('/'));
  }
  return outputs;
}

// Lists the files of src/public (dotfiles included), minus config.public.exclude
async function collect() {
  let entries;
  try {
    entries = await readdir(paths.public.src, { recursive: true, withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }

  return entries
    .filter((entry) => entry.isFile() && !config.public.exclude.includes(entry.name))
    .map((entry) => path.relative(paths.public.src, path.join(entry.parentPath, entry.name)))
    .sort();
}

async function build() {
  const files = await collect();
  const reserved = reservedFolders();
  const pages = await pageOutputs();

  // A copy must never overwrite something the build produces
  for (const rel of files) {
    const out = rel.split(path.sep).join('/');
    const folder = reserved.find((name) => out === name || out.startsWith(`${name}/`));
    if (folder) {
      throw new Error(`${paths.public.src}/${out} would land in dist/${folder}, which the build owns`);
    }
    if (pages.has(out)) {
      throw new Error(`${paths.public.src}/${out} has the same output as the page ${paths.html.pagesBase}/${out.replace(/\.html$/, '.njk')}`);
    }
  }

  for (const rel of files) {
    const target = path.join(paths.public.dest, rel);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(path.join(paths.public.src, rel), target);
  }

  if (files.length > 0) console.log(`[public] ${files.length} file(s) copied to the site root`);
}

export async function publicFiles() {
  try {
    await build();
  } catch (err) {
    // Prod: fail the build. Dev: log and keep watch running.
    if (isProd) throw err;
    console.error(`\n[public] ${err.message}\n`);
    return;
  }

  // Dev: reload the page so new or changed files are picked up
  if (server.active) server.reload();
}
