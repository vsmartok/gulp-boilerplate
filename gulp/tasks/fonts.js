import path from 'node:path';
import { copyFile, glob, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import fontverter from 'fontverter';
import subsetFont from 'subset-font';
import { config } from '../config.js';
import { paths } from '../paths.js';
import { server } from '../utils/server.js';

const { isProd } = config;

// [[0x20, 0x7e], ...] -> "abc..." (subset-font takes the characters to keep as a string)
function rangesToText(ranges) {
  let text = '';
  for (const [from, to] of ranges) {
    for (let cp = from; cp <= to; cp += 1) text += String.fromCodePoint(cp);
  }
  return text;
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

// Converts every font in src/fonts to WOFF2 in dist/assets/fonts (sub-folders are kept):
//   .woff2 -> copied as is (or subset, when subsetting is on)
//   .ttf / .otf / .woff -> converted to .woff2 (and subset, when subsetting is on)
async function build() {
  const { subset, preserveNameIds } = config.fonts;
  const text = subset.enabled ? rangesToText(subset.ranges) : null;
  const outputs = new Map(); // output name (relative, with "/") -> source file

  for await (const file of glob(paths.fonts.entries)) {
    const rel = path.relative(paths.fonts.root, file);
    const outRel = path.join(path.dirname(rel), `${path.basename(rel, path.extname(rel))}.woff2`);
    const outName = outRel.split(path.sep).join('/');

    if (outputs.has(outName)) {
      throw new Error(`"${rel}" and "${outputs.get(outName)}" both produce assets/fonts/${outName}`);
    }
    outputs.set(outName, rel);

    const outFile = path.join(paths.fonts.dest, outRel);
    await mkdir(path.dirname(outFile), { recursive: true });

    // Fonts already split by alphabet (see subset.exclude) are never subset
    const relPosix = rel.split(path.sep).join('/');
    const doSubset = subset.enabled && !subset.exclude.some((prefix) => relPosix.startsWith(prefix));

    try {
      if (!doSubset && path.extname(file) === '.woff2') {
        await copyFile(file, outFile);
      } else {
        const input = await readFile(file);
        const output = doSubset
          ? await subsetFont(input, text, { targetFormat: 'woff2', preserveNameIds })
          : await fontverter.convert(input, 'woff2');
        await writeFile(outFile, output);
      }
    } catch (err) {
      throw new Error(`${rel}: ${err.message}`);
    }

    const [before, after] = await Promise.all([stat(file), stat(outFile)]);
    console.log(`[fonts] ${rel} -> assets/fonts/${outName} (${kb(before.size)} -> ${kb(after.size)})`);
  }

  // A typo in the preload list would produce a <link> to a missing file
  const missing = config.fonts.preload.filter((name) => !outputs.has(name));
  if (missing.length > 0) {
    throw new Error(
      `fonts.preload lists fonts that are not built: ${missing.join(', ')}. ` +
        `Use output names relative to dist/assets/fonts (.woff2). Available: ${[...outputs.keys()].join(', ') || 'none'}`,
    );
  }
}

export async function fonts() {
  try {
    await build();
  } catch (err) {
    // Prod: fail the build. Dev: log and keep watch running.
    if (isProd) throw err;
    console.error(`\n[fonts] ${err.message}\n`);
    return;
  }

  // Dev: fonts cannot be injected into a running page, so reload it
  if (server.active) server.reload();
}
