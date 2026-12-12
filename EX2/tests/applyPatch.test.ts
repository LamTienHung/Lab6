import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { applyPatchTool } from '../src/agent/applyPatch';

// AUDIT_DIR is ".tmp-tests" (vitest.config.ts), so this sandbox is the only writable place
const DIR = '.tmp-tests/patch';
const FILE = `${DIR}/Card.tsx`;
const abs = (rel: string) => path.join(process.cwd(), rel);

type PatchInput = { file: string; find: string; replace: string; reason: string };
type PatchOutput = { applied: boolean; error?: string; diff?: string };

// Call the tool's execute() directly, exactly as the agent runtime does after a human approval
const execute = applyPatchTool.execute as unknown as (
  input: PatchInput,
  options: { toolCallId: string; messages: [] },
) => Promise<PatchOutput>;
const patch = (input: Omit<PatchInput, 'reason'>, id = 'call-1') =>
  execute({ ...input, reason: 'test' }, { toolCallId: id, messages: [] });

const ORIGINAL = [
  'export function Card() {',
  '  return (',
  '    <div>',
  '      <div className="opt" onClick={like}>Like</div>',
  '      <span className="opt" onClick={share}>Share</span>',
  '    </div>',
  '  );',
  '}',
].join('\n');

beforeEach(async () => {
  await mkdir(abs(DIR), { recursive: true });
  await writeFile(abs(FILE), ORIGINAL, 'utf8');
});

afterAll(async () => {
  await rm(abs('.tmp-tests'), { recursive: true, force: true });
});

describe('applyPatch (approval-gated mutating tool)', () => {
  it('applies a snippet that matches exactly once', async () => {
    const result = await patch({
      file: FILE,
      find: '<div className="opt" onClick={like}>Like</div>',
      replace: '<button type="button" className="opt" onClick={like}>Like</button>',
    });
    expect(result.applied).toBe(true);
    expect(await readFile(abs(FILE), 'utf8')).toContain('<button type="button" className="opt" onClick={like}>Like</button>');
  });

  it('regression F-15: a hallucinated "find" is rejected and the file is untouched', async () => {
    const result = await patch({
      file: FILE,
      find: '<div className="opt" onClick={like}>\n  <span>Like</span>\n</div>', // invented markup
      replace: '<button type="button">Like</button>',
    });
    expect(result.applied).toBe(false);
    expect(result.error).toMatch(/matched 0 times/);
    expect(await readFile(abs(FILE), 'utf8')).toBe(ORIGINAL);
  });

  it('rejects an ambiguous snippet that matches more than once', async () => {
    const result = await patch({ file: FILE, find: 'className="opt"', replace: 'className="x"' });
    expect(result.applied).toBe(false);
    expect(result.error).toMatch(/matched 2 times/);
  });

  it('regression F-17: concurrent approved patches on one file are both kept (no lost update)', async () => {
    const [a, b] = await Promise.all([
      patch(
        {
          file: FILE,
          find: '<div className="opt" onClick={like}>Like</div>',
          replace: '<button type="button" className="opt" onClick={like}>Like</button>',
        },
        'call-a',
      ),
      patch(
        {
          file: FILE,
          find: '<span className="opt" onClick={share}>Share</span>',
          replace: '<button type="button" className="opt" onClick={share}>Share</button>',
        },
        'call-b',
      ),
    ]);
    expect(a.applied && b.applied).toBe(true);

    const content = await readFile(abs(FILE), 'utf8');
    expect(content).toContain('onClick={like}>Like</button>');
    expect(content).toContain('onClick={share}>Share</button>');
    expect(content).not.toContain('<span');
  });

  it('keeps CRLF line endings when the model sends an LF snippet (Windows files)', async () => {
    await writeFile(abs(FILE), ORIGINAL.replace(/\n/g, '\r\n'), 'utf8');
    const result = await patch({
      file: FILE,
      find: '    <div>\n      <div className="opt" onClick={like}>Like</div>',
      replace: '    <div>\n      <button type="button" onClick={like}>Like</button>',
    });
    expect(result.applied).toBe(true);
    const content = await readFile(abs(FILE), 'utf8');
    expect(content).toContain('    <div>\r\n      <button type="button" onClick={like}>Like</button>');
    expect(content.includes('\n') && !/[^\r]\n/.test(content)).toBe(true); // every newline is CRLF
  });

  it('inserts "$&" literally (no regex replacement patterns)', async () => {
    const result = await patch({
      file: FILE,
      find: 'Share</span>',
      replace: 'Share $& more</span>',
    });
    expect(result.applied).toBe(true);
    expect(await readFile(abs(FILE), 'utf8')).toContain('Share $& more</span>');
  });

  it('refuses files outside AUDIT_DIR (e.g. the agent\'s own code)', async () => {
    const result = await patch({ file: 'src/agent/run.ts', find: 'MAX_ROUNDS', replace: 'X' });
    expect(result.applied).toBe(false);
    expect(result.error).toMatch(/outside AUDIT_DIR/);
  });

  it('refuses non-source files such as .env', async () => {
    await writeFile(abs(`${DIR}/.env`), 'SECRET=abc\n', 'utf8');
    const result = await patch({ file: `${DIR}/.env`, find: 'SECRET=abc', replace: 'SECRET=' });
    expect(result.applied).toBe(false);
    expect(result.error).toMatch(/only \.tsx\/\.jsx\/\.ts\/\.js\/\.html/);
  });

  it('refuses path traversal outside the project root', async () => {
    const result = await patch({ file: '../EX1/src/app.ts', find: 'express', replace: 'x' });
    expect(result.applied).toBe(false);
    expect(result.error).toMatch(/outside the project root/);
  });
});