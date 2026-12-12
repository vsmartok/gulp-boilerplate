import path from 'node:path';
import { constants } from 'node:fs';
import { copyFile, mkdir, readdir, stat } from 'node:fs/promises';

// Lists the files of `dir` (recursive, dotfiles included) as paths relative to it, sorted.
// Files whose name is in `exclude` are left out. A missing folder is an empty list.
export async function listFiles(dir, exclude = []) {
  let entries;
  try {
    entries = await readdir(dir, { recursive: true, withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }

  return entries
    .filter((entry) => entry.isFile() && !exclude.includes(entry.name))
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
    .sort();
}

async function isUpToDate(source, target) {
  try {
    const [from, to] = await Promise.all([stat(source), stat(target)]);
    return from.size === to.size && to.mtimeMs >= from.mtimeMs;
  } catch {
    return false; // no target yet
  }
}

// Copies the files (relative paths) from srcDir to destDir, creating folders as needed.
// The bytes are copied as they are; where the file system supports it, a copy-on-write clone is
// made, which is instant and takes no extra space.
// skipUnchanged: leave a file alone when its copy has the same size and is not older than the
// source, so re-running after one change does not copy every big file again.
// Returns { copied, skipped }.
export async function copyFiles(files, srcDir, destDir, { skipUnchanged = false } = {}) {
  let copied = 0;
  let skipped = 0;

  for (const rel of files) {
    const source = path.join(srcDir, rel);
    const target = path.join(destDir, rel);

    if (skipUnchanged && (await isUpToDate(source, target))) {
      skipped += 1;
      continue;
    }

    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(source, target, constants.COPYFILE_FICLONE);
    copied += 1;
  }

  return { copied, skipped };
}
