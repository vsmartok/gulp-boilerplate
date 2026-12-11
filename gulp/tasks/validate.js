import path from 'node:path';
import { glob } from 'node:fs/promises';
import { FileSystemConfigLoader, HtmlValidate, formatterFactory } from 'html-validate/node';
import { config } from '../config.js';
import { paths } from '../paths.js';

// Rules live in .htmlvalidate.json (project root).
// Validates the built files in dist/, so line numbers refer to the output HTML.
async function run({ failOnError }) {
  const files = [];
  for await (const file of glob(`${paths.dist}/**/*.html`)) files.push(path.resolve(file));

  if (files.length === 0) {
    console.warn('[html:validate] No HTML files found in dist/, run a build first.');
    return;
  }

  // FileSystemConfigLoader makes the API read .htmlvalidate.json, like the CLI does
  const htmlvalidate = new HtmlValidate(new FileSystemConfigLoader());
  const report = await htmlvalidate.validateMultipleFiles(files);
  if (report.valid) return;

  console.error(formatterFactory('stylish')(report.results));

  // Prod: invalid markup must not be handed over. Dev: just report it.
  if (failOnError) {
    throw new Error(`HTML validation failed: ${report.errorCount} error(s), ${report.warningCount} warning(s)`);
  }
}

// `gulp validate`: always runs, fails on errors
export function validate() {
  return run({ failOnError: true });
}

// Used by build/dev: respects config.html.validate.enabled; only prod fails the build
export function validateIfEnabled() {
  if (!config.html.validate.enabled) return Promise.resolve();
  return run({ failOnError: config.isProd });
}
