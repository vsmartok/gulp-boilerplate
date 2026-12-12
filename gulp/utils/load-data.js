import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { config, isProd } from '../config.js';

// Names templates already use for build-time globals (config.html.globals)
// plus "root", the per-page path to the site root that html.js passes to every page
const RESERVED_GLOBALS = new Set([...Object.keys(config.html.globals), 'root']);
const VALID_IDENTIFIER = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;

// site-data.json -> siteData
function toGlobalName(filename) {
  const stem = path.basename(filename, '.json');
  return stem.replace(/[-_\s]+([a-zA-Z0-9_$])/g, (_, ch) => ch.toUpperCase());
}

// In prod a data problem fails the build; in dev it is collected and shown in the browser.
function fail(errors, file, reason) {
  if (isProd) throw new Error(`${file}: ${reason}`);
  console.error(`[html:data] ${file}: ${reason}`);
  errors.push({ file, message: reason });
}

// Loads every *.json from `dataDir` (not recursive).
// Each file becomes a template global named after the file: site.json -> {{ site }}.
// Returns { data, errors }.
export function loadData(dataDir) {
  const dir = path.resolve(dataDir);
  let entries;

  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return { data: {}, errors: [] };
    throw err;
  }

  const data = {};
  const errors = [];
  const owners = new Map(); // variable name -> file that defined it

  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const { name } of files) {
    const varName = toGlobalName(name);

    if (!VALID_IDENTIFIER.test(varName)) {
      fail(errors, name, `Cannot derive a valid variable name ("${varName}") from the file name.`);
      continue;
    }
    if (RESERVED_GLOBALS.has(varName)) {
      fail(errors, name, `Variable name "${varName}" is reserved by the build system.`);
      continue;
    }
    if (owners.has(varName)) {
      fail(errors, name, `Variable name "${varName}" conflicts with "${owners.get(varName)}".`);
      continue;
    }
    owners.set(varName, name);

    try {
      data[varName] = JSON.parse(readFileSync(path.join(dir, name), 'utf8'));
    } catch (err) {
      fail(errors, name, `Invalid JSON: ${err.message}`);
    }
  }

  return { data, errors };
}
