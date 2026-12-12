import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { scanEnvLeaks } from '../src/server/tools/checkEnvLeaks';
import { auditButtons } from '../src/server/tools/auditWcagButtons';
import { readSource } from '../src/server/tools/readSource';

// Self-contained sandbox: CI has no fixtures/.env (gitignored), so tests build their own inputs
const SCAN_DIR = '.tmp-tests/scan';
const abs = (...p: string[]) => path.join(process.cwd(), SCAN_DIR, ...p);

const ENV_FILE = [
  'CLOUDINARY_API_SECRET=fake_secret_0123456789abcdefghij',
  'DATABASE_PASSWORD=NotARealPassw0rd123456',
  'LEGACY_API_URL=https://lab6-legacy-demo.herokuapp.com/api',
].join('\n');

// Line numbers matter: see the comments on the right
const CARD_TSX = [
  "const PAYMENT_SECRET = 'demo_live_0123456789abcdef';", // 1  hardcoded secret
  'const SECRET_TOKEN = process.env.SECRET_TOKEN;', //       2  env reference, NOT a leak
  'export function Card() {', //                             3
  '  return (', //                                           4
  '    <section>', //                                        5
  '      {/* use a semantic <button> instead of a div */}', // 6  F-13 trap: tag inside a comment
  '      <div className="opt" onClick={go}>Like</div>', //   7  clickable-non-button
  '      <button type="button" onClick={go}>', //            8  button-without-name
  '        <svg width="16" height="16" />', //               9
  '      </button>', //                                      10
  '      <span onClick={() => go()}>Share</span>', //        11 clickable-non-button
  '      <div role="button" tabIndex={0} onClick={go}>OK</div>', // 12 OK: role + tabIndex
  '      <button type="button" aria-label="Close" onClick={go}><svg /></button>', // 13 OK: aria-label
  '      <button type="button" onClick={go}>Save</button>', // 14 OK: visible text
  '    </section>', //                                       15
  '  );', //                                                 16
  '}', //                                                    17
].join('\n');

beforeAll(async () => {
  await mkdir(abs('src'), { recursive: true });
  await writeFile(abs('.env'), ENV_FILE, 'utf8');
  await writeFile(abs('src', 'Card.tsx'), CARD_TSX, 'utf8');
});

afterAll(async () => {
  await rm(abs(), { recursive: true, force: true });
});

describe('check_env_leaks → scanEnvLeaks()', () => {
  it('flags an un-ignored .env, hardcoded secrets and dead Heroku URLs', async () => {
    const report = await scanEnvLeaks(SCAN_DIR);
    const kinds = report.findings.map((f) => f.kind);

    expect(report.clean).toBe(false);
    expect(kinds.filter((k) => k === 'env-not-gitignored')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'hardcoded-secret')).toHaveLength(3); // 2 in .env + PAYMENT_SECRET
    expect(kinds.filter((k) => k === 'dead-heroku-url')).toHaveLength(1);
  });

  it('does not treat process.env references as leaks', async () => {
    const report = await scanEnvLeaks(SCAN_DIR);
    const cardLine2 = report.findings.find((f) => f.file.endsWith('Card.tsx') && f.line === 2);
    expect(cardLine2).toBeUndefined();
  });

  it('never echoes a full secret value back to the model (masking)', async () => {
    const report = await scanEnvLeaks(SCAN_DIR);
    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain('fake_secret_0123456789abcdefghij');
    expect(serialized).not.toContain('demo_live_0123456789abcdef');
    expect(serialized).toContain('fake…(32 chars)');
  });

  it('stops flagging the .env once a local .gitignore covers it', async () => {
    await writeFile(abs('.gitignore'), '.env\n', 'utf8');
    try {
      const report = await scanEnvLeaks(SCAN_DIR);
      expect(report.findings.some((f) => f.kind === 'env-not-gitignored')).toBe(false);
    } finally {
      await rm(abs('.gitignore'), { force: true });
    }
  });

  it('refuses paths outside the project root (path traversal)', async () => {
    await expect(scanEnvLeaks('../EX1')).rejects.toThrow(/outside the project root/);
  });
});

describe('audit_wcag_buttons → auditButtons()', () => {
  it('finds exactly the three planted violations', async () => {
    const report = await auditButtons(SCAN_DIR);
    const found = report.violations.map((v) => `${v.rule}@${v.line}`).sort();
    expect(found).toEqual(['button-without-name@8', 'clickable-non-button@11', 'clickable-non-button@7']);
  });

  it('regression F-13: a <button> mentioned inside a comment does not hide a real unnamed button', async () => {
    const report = await auditButtons(SCAN_DIR);
    expect(report.violations.some((v) => v.rule === 'button-without-name' && v.line === 8)).toBe(true);
  });

  it('accepts role+tabIndex, aria-label and visible text as valid patterns', async () => {
    const report = await auditButtons(SCAN_DIR);
    const lines = report.violations.map((v) => v.line);
    expect(lines).not.toContain(12);
    expect(lines).not.toContain(13);
    expect(lines).not.toContain(14);
  });

  it('refuses paths outside the project root', async () => {
    await expect(auditButtons('../EX0')).rejects.toThrow(/outside the project root/);
  });
});

describe('read_source → readSource()', () => {
  it('returns exact text with line numbers for a requested range', async () => {
    const source = await readSource(`${SCAN_DIR}/src/Card.tsx`, 7, 8);
    expect(source.totalLines).toBe(17);
    expect(source.content).toBe(
      ['7 |       <div className="opt" onClick={go}>Like</div>', '8 |       <button type="button" onClick={go}>'].join('\n'),
    );
  });

  it('never exposes .env files to the agent', async () => {
    await expect(readSource(`${SCAN_DIR}/.env`)).rejects.toThrow(/\.env files are never exposed/);
  });

  it('refuses paths outside the project root', async () => {
    await expect(readSource('../EX1/.env')).rejects.toThrow(/outside the project root/);
  });
});