import path from 'node:path';
import { glob, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { optimize } from 'svgo';
import { config } from '../config.js';
import { paths } from '../paths.js';
import { server } from '../utils/server.js';

const { isProd } = config;

// An id must be usable in <use href="sprite.svg#id"> and in CSS selectors
const VALID_ID = /^[A-Za-z_][\w-]*$/;

// ui/color-logo.svg -> { id: 'ui-logo', keepColors: true }
function describe(rel) {
  const { dir, name } = path.parse(rel);
  const { colorPrefix } = config.sprite;
  const keepColors = Boolean(colorPrefix) && name.startsWith(colorPrefix);
  const base = keepColors ? name.slice(colorPrefix.length) : name;
  const id = [...dir.split(path.sep).filter(Boolean), base].join('-');
  return { id, keepColors };
}

function svgoOptions(id, keepColors) {
  return {
    multipass: true,
    plugins: [
      {
        name: 'preset-default',
        params: {
          overrides: {
            // The symbol needs a viewBox to scale
            removeViewBox: false,
            ...(keepColors ? {} : { convertColors: { currentColor: true } }),
          },
        },
      },
      // A <title> inside a symbol would show as a tooltip on every icon; give the <svg> that uses
      // the icon its own aria-label / <title> instead
      'removeTitle',
      // Drops width/height (the size comes from CSS) and adds a viewBox if it is missing
      'removeDimensions',
      // Ids and classes inside an icon (gradients, clip paths) must not clash across icons
      { name: 'prefixIds', params: { prefix: id } },
    ],
  };
}

// Attributes of the root <svg> that must not be copied to the <symbol>
const ROOT_ONLY = new Set(['xmlns', 'xmlns:xlink', 'width', 'height', 'version', 'id', 'viewBox']);

// <svg ...>...</svg> (already normalized by SVGO) -> <symbol id="..." viewBox="..." ...>...</symbol>
function toSymbol(id, svg, rel) {
  const match = /^\s*<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/.exec(svg);
  if (!match) throw new Error(`${rel}: expected a single <svg> root element`);

  const attrs = {};
  for (const [, name, value] of match[1].matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[name] = value;

  if (!attrs.viewBox) {
    throw new Error(`${rel}: no viewBox, and no width/height to derive it from`);
  }

  // Presentation attributes of the root (fill, stroke, stroke-width...) move to the symbol
  const rest = Object.entries(attrs)
    .filter(([name]) => !ROOT_ONLY.has(name))
    .map(([name, value]) => ` ${name}="${value}"`)
    .join('');

  return `<symbol id="${id}" viewBox="${attrs.viewBox}"${rest}>${match[2]}</symbol>`;
}

async function build() {
  const symbols = new Map(); // id -> { symbol, rel }

  for await (const file of glob(paths.sprite.entries)) {
    if (path.basename(file).startsWith('.')) continue;
    if (!(await stat(file)).isFile()) continue;

    const rel = path.relative(paths.sprite.src, file);
    const { id, keepColors } = describe(rel);

    if (!VALID_ID.test(id)) {
      throw new Error(`${rel}: "${id}" is not a valid icon id (letters, digits, "-" and "_", starting with a letter)`);
    }
    if (symbols.has(id)) {
      throw new Error(`"${rel}" and "${symbols.get(id).rel}" both give the icon id "${id}"`);
    }

    try {
      const { data } = optimize(await readFile(file, 'utf8'), { path: file, ...svgoOptions(id, keepColors) });
      symbols.set(id, { symbol: toSymbol(id, data, rel), rel });
    } catch (err) {
      throw new Error(err.message.startsWith(rel) ? err.message : `${rel}: ${err.message}`);
    }
  }

  const outFile = path.join(paths.sprite.dest, paths.sprite.file);

  if (symbols.size === 0) {
    await rm(outFile, { force: true }); // the last icon was deleted while watching
    return;
  }

  const body = [...symbols.keys()]
    .sort()
    .map((id) => symbols.get(id).symbol)
    .join('\n');
  const sprite = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">\n${body}\n</svg>\n`;

  await mkdir(paths.sprite.dest, { recursive: true });
  await writeFile(outFile, sprite);
  console.log(
    `[sprite] ${symbols.size} icon(s) -> ${paths.sprite.file} (${(Buffer.byteLength(sprite) / 1024).toFixed(1)} KB)`,
  );
}

export async function sprite() {
  try {
    await build();
  } catch (err) {
    // Prod: fail the build. Dev: log and keep watch running.
    if (isProd) throw err;
    console.error(`\n[sprite] ${err.message}\n`);
    return;
  }

  // Dev: an external <use> sprite is cached by the page, so reload it
  if (server.active) server.reload();
}
