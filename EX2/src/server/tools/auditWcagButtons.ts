import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { log } from '../../shared/log';
import { readTextSafe, resolveInsideRoot, walkFiles } from '../../shared/walk';

// ---- Output contract ----
const ViolationSchema = z.object({
  file: z.string(),
  line: z.number().int(),
  rule: z.enum(['clickable-non-button', 'button-without-name']),
  element: z.string(),
  snippet: z.string(),
  fix: z.string(),
});

export const WcagReportSchema = z.object({
  scannedDir: z.string(),
  filesScanned: z.number().int(),
  truncated: z.boolean(),
  clean: z.boolean(),
  violationCount: z.number().int(),
  violations: z.array(ViolationSchema),
});

type Violation = z.infer<typeof ViolationSchema>;
type WcagReport = z.infer<typeof WcagReportSchema>;

// ---- Detection rules (JSX / HTML source) ----
const COMPONENT_EXTENSIONS = ['.tsx', '.jsx', '.html'];
// Attribute run that tolerates simple {...} expressions such as onClick={() => x()}
const ATTRS = String.raw`((?:[^>{]|\{[^}]*\})*)`;
const CLICKABLE_NON_BUTTON = new RegExp(String.raw`<(div|span|li|p|img|section|article)\b${ATTRS}>`, 'g');
const BUTTON = new RegExp(String.raw`<button\b${ATTRS}>([\s\S]*?)</button>`, 'g');
// JSX {/* */}, JS /* */ and HTML <!-- --> comments
const COMMENTS = /\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g;

const lineOf = (text: string, index: number) => text.slice(0, index).split('\n').length;
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 120);
const hasAttr = (attrs: string, name: string) => new RegExp(String.raw`\b${name}\s*=`).test(attrs);

// Blank out comments so tags mentioned inside them (e.g. "use a <button>") are not parsed.
// Newlines are kept, so reported line numbers still match the original file.
const blankComments = (text: string) => text.replace(COMMENTS, (c) => c.replace(/[^\n]/g, ' '));

// Pure audit logic (exported for unit tests in EX3)
export async function auditButtons(dir: string): Promise<WcagReport> {
  const rootAbs = resolveInsideRoot(dir);
  const { files, truncated } = await walkFiles(rootAbs, COMPONENT_EXTENSIONS);
  const violations: Violation[] = [];
  let filesScanned = 0;

  for (const file of files) {
    const raw = await readTextSafe(file.absPath);
    if (raw === null) continue;
    filesScanned++;
    const text = blankComments(raw);

    // Rule 1: click handler on a non-interactive element (unless properly given role + tabIndex)
    for (const match of text.matchAll(CLICKABLE_NON_BUTTON)) {
      const tag = match[1] ?? 'div';
      const attrs = match[2] ?? '';
      if (!hasAttr(attrs, 'onClick')) continue;
      if (hasAttr(attrs, 'role') && hasAttr(attrs, 'tabIndex')) continue;
      violations.push({
        file: file.relPath,
        line: lineOf(text, match.index ?? 0),
        rule: 'clickable-non-button',
        element: `<${tag}>`,
        snippet: oneLine(match[0]),
        fix: `Replace <${tag} onClick> with <button type="button"> (keyboard + screen reader support).`,
      });
    }

    // Rule 2: <button> without an accessible name (no text, no aria-label / aria-labelledby / title)
    for (const match of text.matchAll(BUTTON)) {
      const attrs = match[1] ?? '';
      const inner = match[2] ?? '';
      if (hasAttr(attrs, 'aria-label') || hasAttr(attrs, 'aria-labelledby') || hasAttr(attrs, 'title')) continue;
      const visibleText = inner.replace(/<[^>]*>/g, '').trim();
      if (visibleText.length > 0) continue; // has text or a {expression} that renders text
      violations.push({
        file: file.relPath,
        line: lineOf(text, match.index ?? 0),
        rule: 'button-without-name',
        element: '<button>',
        snippet: oneLine(match[0]),
        fix: 'Add aria-label="..." (or visible text) describing the action.',
      });
    }
  }

  return {
    scannedDir: dir,
    filesScanned,
    truncated,
    clean: violations.length === 0,
    violationCount: violations.length,
    violations,
  };
}

// ---- MCP registration ----
export function registerAuditWcagButtons(server: McpServer): void {
  server.registerTool(
    'audit_wcag_buttons',
    {
      title: 'Audit WCAG buttons',
      description:
        'Read-only scan of .tsx/.jsx/.html files for clickable non-button elements (div/span with onClick) ' +
        'and <button> elements without an accessible name (WCAG 2.2 AA, 4.1.2 Name, Role, Value).',
      inputSchema: z.object({
        dir: z.string().default('fixtures').describe('Folder to scan, relative to the EX2 project root'),
      }),
      outputSchema: WcagReportSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ dir }) => {
      log.info(`audit_wcag_buttons: scanning "${dir}"`);
      try {
        const report = await auditButtons(dir);
        const summary = report.clean
          ? `Clean: no button accessibility issues in "${dir}".`
          : `Found ${report.violationCount} accessibility violation(s) in "${dir}".`;
        return {
          isError: !report.clean,
          content: [{ type: 'text' as const, text: `${summary}\n${JSON.stringify(report, null, 2)}` }],
          structuredContent: report,
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        log.error('audit_wcag_buttons failed', { message });
        return { isError: true, content: [{ type: 'text' as const, text: `Audit failed: ${message}` }] };
      }
    },
  );
}