import { createHash } from 'node:crypto';
import path from 'node:path';
import { copyFile, glob, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { config } from '../config.js';
import { paths } from '../paths.js';
import { server } from '../utils/server.js';

const { isProd } = config;

// Only these get .webp / .avif versions; everything else is copied as is
const RASTER = new Set(['.jpg', '.jpeg', '.png']);

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

// Runs fn over items, `limit` at a time
async function pool(items, limit, fn) {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length > 0) await fn(queue.shift());
  });
  await Promise.all(workers);
}

// Converts one image to `format`, reusing .cache/images when the same source and options were
// converted before. Returns { data, cached }.
async function convert(input, format, options) {
  const key = createHash('sha1')
    .update(input)
    .update(`${format}:${JSON.stringify(options)}:${sharp.versions.sharp}`)
    .digest('hex');
  const cacheFile = path.join(paths.cache.images, `${key}.${format}`);

  try {
    return { data: await readFile(cacheFile), cached: true };
  } catch {
    // not cached yet
  }

  // rotate() applies the EXIF orientation: sharp drops the metadata from the converted file
  const data = await sharp(input).rotate()[format](options).toBuffer();
  await mkdir(paths.cache.images, { recursive: true });
  await writeFile(cacheFile, data);
  return { data, cached: false };
}

// Lists every file of the image folders with its source/output paths
async function collect() {
  const files = [];
  for (const dir of paths.images) {
    for await (const file of glob(`${dir.src}/**/*`)) {
      if (path.basename(file).startsWith('.')) continue; // .gitkeep etc.
      if (!(await stat(file)).isFile()) continue;
      const rel = path.relative(dir.src, file);
      files.push({ dir, file, rel, out: path.join(dir.dest, rel) });
    }
  }
  return files;
}

async function build() {
  const files = await collect();
  const formats = Object.entries(config.images.formats);

  // Two sources must not produce the same file (hero.jpg + hero.png -> hero.webp)
  const outputs = new Map();
  const claim = (outFile, source) => {
    if (outputs.has(outFile)) {
      throw new Error(`"${source}" and "${outputs.get(outFile)}" both produce ${outFile}`);
    }
    outputs.set(outFile, source);
  };
  for (const { dir, rel, out } of files) {
    const source = `${dir.src}/${rel}`;
    claim(out, source);
    if (RASTER.has(path.extname(rel).toLowerCase())) {
      for (const [format] of formats) claim(out.replace(/\.[^.]+$/, `.${format}`), source);
    }
  }

  const stats = { copied: 0, converted: 0, cached: 0 };

  await pool(files, config.images.concurrency, async ({ dir, file, rel, out }) => {
    await mkdir(path.dirname(out), { recursive: true });
    await copyFile(file, out);
    stats.copied += 1;

    if (!RASTER.has(path.extname(file).toLowerCase())) return;

    const input = await readFile(file);
    const sizes = [];
    let fresh = false;

    try {
      for (const [format, options] of formats) {
        const result = await convert(input, format, options);
        await writeFile(out.replace(/\.[^.]+$/, `.${format}`), result.data);
        sizes.push(`${format} ${kb(result.data.length)}`);
        if (result.cached) stats.cached += 1;
        else {
          stats.converted += 1;
          fresh = true;
        }
      }
    } catch (err) {
      throw new Error(`${dir.src}/${rel}: ${err.message}`);
    }

    if (fresh) console.log(`[images] ${dir.src}/${rel} (${kb(input.length)}) -> ${sizes.join(', ')}`);
  });

  console.log(
    `[images] ${stats.copied} file(s) copied, ${stats.converted} converted, ${stats.cached} from cache`,
  );
}

export async function images() {
  try {
    await build();
  } catch (err) {
    // Prod: fail the build. Dev: log and keep watch running.
    if (isProd) throw err;
    console.error(`\n[images] ${err.message}\n`);
    return;
  }

  // Dev: reload the page so new or changed images show up
  if (server.active) server.reload();
}
