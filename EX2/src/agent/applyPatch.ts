import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tool } from 'ai';
import { z } from 'zod';
import { resolveInsideRoot } from '../shared/walk';

const MAX_SNIPPET = 2000;
const PATCHABLE = /\.(tsx|jsx|ts|js|html)$/;

// Folder the agent may modify (read at call time so dotenv has already loaded)
const auditRootAbs = () => resolveInsideRoot(process.env.AUDIT_DIR ?? 'fixtures');

// Minimal unified-style diff for the tool result
const toDiff = (find: string, replace: string) =>
  [...find.split('\n').map((l) => `- ${l}`), ...replace.split('\n').map((l) => `+ ${l}`)].join('\n');

// Write lock: the SDK runs tool calls of one step concurrently, so two patches on the same
// file could read the same original and overwrite each other (lost update). Chain them instead.
let writeQueue: Promise<unknown> = Promise.resolve();
function serialized<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => undefined);
  return run;
}

type PatchResult = { applied: true; file: string; reason: string; diff: string } | { applied: false; error: string };

// Print the REAL outcome so the reviewer never has to trust the agent's own summary
function report(result: PatchResult): PatchResult {
  if (result.applied) console.log(`  [applyPatch] APPLIED  ${result.file} (${result.reason})`);
  else console.log(`  [applyPatch] REJECTED ${result.error}`);
  return result;
}

async function patchFile(file: string, find: string, replace: string, reason: string): Promise<PatchResult> {
  // Guard 1: inside the project root (no path traversal)
  let abs: string;
  try {
    abs = resolveInsideRoot(file);
  } catch (err) {
    return { applied: false, error: err instanceof Error ? err.message : String(err) };
  }

  // Guard 2: inside AUDIT_DIR only (never EX0/EX1 or the agent's own code)
  const rel = path.relative(auditRootAbs(), abs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    return { applied: false, error: `Refused: ${file} is outside AUDIT_DIR` };
  }

  // Guard 3: source files only (no .env, no package.json)
  if (!PATCHABLE.test(abs)) {
    return { applied: false, error: 'Refused: only .tsx/.jsx/.ts/.js/.html files can be patched' };
  }

  let original: string;
  try {
    original = await readFile(abs, 'utf8'); // read the LATEST content inside the lock
  } catch {
    return { applied: false, error: `File not found: ${file}` };
  }

  // Windows files use CRLF; match the model's LF snippet against the real line endings
  const eol = original.includes('\r\n') ? '\r\n' : '\n';
  const findEol = find.replace(/\r?\n/g, eol);
  const replaceEol = replace.replace(/\r?\n/g, eol);

  // Guard 4: the snippet must be unambiguous
  const matches = original.split(findEol).length - 1;
  if (matches !== 1) {
    return { applied: false, error: `"find" must match exactly once in ${file} (matched ${matches} times)` };
  }

  // Function replacer avoids special "$&" patterns in the replacement text
  await writeFile(abs, original.replace(findEol, () => replaceEol), 'utf8');
  return { applied: true, file, reason, diff: toDiff(find, replace) };
}

// MUTATING tool. It only runs after a human approves it (toolApproval: 'user-approval' in qaAgent.ts).
export const applyPatchTool = tool({
  description:
    'MUTATING: replace ONE exact snippet in a source file inside the audit folder to fix an accessibility ' +
    'or secret-leak finding. "find" must match the current file text exactly once. Requires human approval.',
  inputSchema: z.object({
    file: z.string().describe('Path relative to the EX2 root, e.g. fixtures/src/BadCard.tsx'),
    find: z.string().min(1).max(MAX_SNIPPET).describe('Exact existing text; must occur exactly once'),
    replace: z.string().max(MAX_SNIPPET).describe('Replacement text'),
    reason: z.string().max(300).describe('Which finding this patch fixes'),
  }),
  execute: ({ file, find, replace, reason }) =>
    serialized(async () => report(await patchFile(file, find, replace, reason))),
});