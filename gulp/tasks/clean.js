import { rm } from 'node:fs/promises';
import { paths } from '../paths.js';

// Removes the build folder before a fresh build. force: true - do not fail if it is missing.
export function clean() {
  return rm(paths.dist, { recursive: true, force: true });
}
