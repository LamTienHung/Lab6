import { google } from '@ai-sdk/google';
import { ToolLoopAgent, isStepCount, type ToolSet } from 'ai';
import { applyPatchTool } from './applyPatch';

// Hard cap on agent iterations (slide 27 / HW2): prevents runaway loops and token burn
export const MAX_STEPS = 15;

// Bounded QA agent: read-only MCP tools run freely, the mutating patch tool needs a human "yes"
export function createQaAgent(mcpTools: ToolSet) {
  const auditDir = process.env.AUDIT_DIR ?? 'fixtures';
  const auditUrl = process.env.AUDIT_URL ?? 'http://localhost:5173';

  return new ToolLoopAgent({
    model: google(process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite'),
    instructions: [
      'You are a web-dev QA agent auditing a React project for WCAG 2.2 AA issues and secret leaks.',
      `Scope: you may only inspect and patch files under "${auditDir}". Never touch anything else.`,
      'Procedure:',
      `1. Call check_env_leaks and audit_wcag_buttons with dir="${auditDir}".`,
      '   A result with isError=true means findings were detected, not that the tool crashed.',
      `2. Call browser_navigate with url="${auditUrl}", then browser_snapshot, and look for unlabelled`,
      '   buttons, missing image alt text and missing headings in the live accessibility tree.',
      '   If the page cannot be reached, say so and continue with the source findings.',
      '3. Before proposing any patch, call read_source on the file. Copy "find" VERBATIM from that output,',
      '   without the "NN | " line-number prefix, keeping the exact indentation.',
      '   Replace whole elements, including the closing tag (e.g. <div ...>...</div> -> <button ...>...</button>).',
      '4. Call applyPatch once per finding with the smallest exact change. Do not patch .env files or',
      '   secrets; report them for a human instead.',
      '5. Only call a patch "applied" if its tool result says applied: true. If it failed, say so.',
      '6. Finish with a short report: findings, patches applied / rejected / failed, items left for a human.',
      'Never invent file contents: only use text returned by read_source or other tool results.',
    ].join('\n'),
    tools: { ...mcpTools, applyPatch: applyPatchTool },
    stopWhen: isStepCount(MAX_STEPS),
    toolApproval: {
      applyPatch: 'user-approval', // human-in-the-loop gate before any disk write
    },
  });
}