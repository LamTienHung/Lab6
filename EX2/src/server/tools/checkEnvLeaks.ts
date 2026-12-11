import path from 'node:path';
import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { log } from '../../shared/log';
import { readTextSafe, resolveInsideRoot, walkFiles } from '../../shared/walk';

// ---- Output contract (advertised to the host as JSON Schema) ----
const FindingSchema = z.object({
  file: z.string(),
  line: z.number().int(), // 0 = whole-file finding
  kind: z.enum(['hardcoded-secret', 'dead-heroku-url', 'env-not-gitignored']),
  detail: z.string(),
});

export const EnvLeakReportSchema = z.object({
  scannedDir: z.string(),
  filesScanned: z.number().int(),
  truncated: z.boolean(),
  clean: z.boolean(),
  findingCount: z.number().int(),
  findings: z.array(FindingSchema),
});

type Finding = z.infer<typeof FindingSchema>;
type EnvLeakReport = z.infer<typeof EnvLeakReportSchema>;

// ---- Detection rules ----
const SCAN_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.yml', '.yaml'];
// NAME containing SECRET/PASSWORD/TOKEN/... assigned a literal of 12+ chars
const SECRET_ASSIGNMENT =
  /\b([A-Za-z0-9_]*(?:SECRET|PASSWORD|TOKEN|API_KEY|PRIVATE_KEY|ACCESS_KEY)[A-Za-z0-9_]*)\s*[:=]\s*['"`]?([^\s'"`;,]{12,})/i;
const HEROKU_URL = /https?:\/\/[a-z0-9-]+\.herokuapp\.com\S*/i;
const ENV_IGNORE_PATTERNS = new Set(['.env', '.env*', '*.env', '.env.*', '**/.env']);

const isEnvFile = (name: string) => name.startsWith('.env') && name !== '.env.example';
// Never echo a full secret back to the model
const mask = (value: string) => `${value.slice(0, 4)}…(${value.length} chars)`;
// process.env.X / import.meta.env.X / template expressions are references, not leaks
const isReference = (value: string) =>
  /^(process\.env|import\.meta\.env|env\.)/.test(value) || value.includes('${') || value.includes('(');

// Is this .env file covered by a .gitignore between its folder and the scan root?
async function isGitignored(fileAbs: string, rootAbs: string): Promise<boolean> {
  let dir = path.dirname(fileAbs);
  for (;;) {
    const content = await readTextSafe(path.join(dir, '.gitignore')).catch(() => null);
    if (content && content.split(/\r?\n/).some((l) => ENV_IGNORE_PATTERNS.has(l.trim()))) return true;
    if (dir === rootAbs) return false;
    const parent = path.dirname(dir);
    if (parent === dir) return false;
    dir = parent;
  }
}

// Pure scan logic (exported so it can be unit-tested in EX3)
export async function scanEnvLeaks(dir: string): Promise<EnvLeakReport> {
  const rootAbs = resolveInsideRoot(dir); // throws on path traversal
  const { files, truncated } = await walkFiles(rootAbs, null);
  const findings: Finding[] = [];
  let filesScanned = 0;

  for (const file of files) {
    const name = path.basename(file.absPath);
    const envFile = isEnvFile(name);
    if (name === 'package-lock.json') continue;
    if (!envFile && !SCAN_EXTENSIONS.some((ext) => name.endsWith(ext))) continue;

    const text = await readTextSafe(file.absPath);
    if (text === null) continue; // oversized file skipped
    filesScanned++;

    if (envFile && !(await isGitignored(file.absPath, rootAbs))) {
      findings.push({
        file: file.relPath,
        line: 0,
        kind: 'env-not-gitignored',
        detail: `${name} is not covered by a .gitignore inside "${dir}"`,
      });
    }

    text.split(/\r?\n/).forEach((lineText, index) => {
      const secret = SECRET_ASSIGNMENT.exec(lineText);
      if (secret?.[1] && secret[2] && !isReference(secret[2])) {
        findings.push({
          file: file.relPath,
          line: index + 1,
          kind: 'hardcoded-secret',
          detail: `${secret[1]} = ${mask(secret[2])}`,
        });
      }
      const heroku = HEROKU_URL.exec(lineText);
      if (heroku) {
        findings.push({ file: file.relPath, line: index + 1, kind: 'dead-heroku-url', detail: heroku[0] });
      }
    });
  }

  return {
    scannedDir: dir,
    filesScanned,
    truncated,
    clean: findings.length === 0,
    findingCount: findings.length,
    findings,
  };
}

// ---- MCP registration (v2 registerTool with input + output schemas) ----
export function registerCheckEnvLeaks(server: McpServer): void {
  server.registerTool(
    'check_env_leaks',
    {
      title: 'Check env & secret leaks',
      description:
        'Read-only scan of a project folder for hardcoded secrets, .env files not covered by .gitignore, ' +
        'and dead *.herokuapp.com URLs. Secret values are masked in the output.',
      inputSchema: z.object({
        dir: z.string().default('fixtures').describe('Folder to scan, relative to the EX2 project root'),
      }),
      outputSchema: EnvLeakReportSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ dir }) => {
      log.info(`check_env_leaks: scanning "${dir}"`);
      try {
        const report = await scanEnvLeaks(dir);
        const summary = report.clean
          ? `Clean: no leaks found in "${dir}".`
          : `Found ${report.findingCount} leak(s) in "${dir}".`;
        return {
          // Planted defects are reported as a recoverable tool error so the agent reacts to them
          isError: !report.clean,
          content: [{ type: 'text' as const, text: `${summary}\n${JSON.stringify(report, null, 2)}` }],
          structuredContent: report,
        };
      } catch (err) {
        // Expected failures (bad path, unreadable folder) never crash the process
        const message = err instanceof Error ? err.message : String(err);
        log.error('check_env_leaks failed', { message });
        return { isError: true, content: [{ type: 'text' as const, text: `Scan failed: ${message}` }] };
      }
    },
  );
}