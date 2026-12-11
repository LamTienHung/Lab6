import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

// Safety bounds for any scan triggered by an agent
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage']);
export const MAX_FILES = 500;
export const MAX_FILE_BYTES = 512 * 1024; // 512 KB per file

// All tools are sandboxed to the folder the server was started from (EX2/)
export const PROJECT_ROOT = process.cwd();

// Resolve a user/agent-supplied path and refuse anything outside PROJECT_ROOT (path traversal guard)
export function resolveInsideRoot(dir: string): string {
  const abs = path.resolve(PROJECT_ROOT, dir);
  const rel = path.relative(PROJECT_ROOT, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Path "${dir}" is outside the project root`);
  }
  return abs;
}

export interface WalkedFile {
  absPath: string;
  relPath: string; // forward slashes, relative to PROJECT_ROOT
}

// Recursive file listing with skip-list, extension filter and a hard file cap.
// Symlinks are not followed (Dirent.isDirectory() is false for them).
export async function walkFiles(
  rootAbs: string,
  extensions: string[] | null,
): Promise<{ files: WalkedFile[]; truncated: boolean }> {
  const files: WalkedFile[] = [];
  let truncated = false;

  async function visit(dirAbs: string): Promise<void> {
    const entries = await readdir(dirAbs, { withFileTypes: true });
    for (const entry of entries) {
      if (files.length >= MAX_FILES) {
        truncated = true;
        return;
      }
      const abs = path.join(dirAbs, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) await visit(abs);
      } else if (entry.isFile()) {
        if (extensions && !extensions.some((ext) => entry.name.endsWith(ext))) continue;
        files.push({ absPath: abs, relPath: path.relative(PROJECT_ROOT, abs).split(path.sep).join('/') });
      }
    }
  }

  await visit(rootAbs);
  return { files, truncated };
}

// Read a text file only if it is small enough; returns null for oversized files
export async function readTextSafe(absPath: string): Promise<string | null> {
  const info = await stat(absPath);
  if (info.size > MAX_FILE_BYTES) return null;
  return readFile(absPath, 'utf8');
}