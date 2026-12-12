import 'dotenv/config';
import { createInterface } from 'node:readline/promises';
import type { ModelMessage, ToolSet } from 'ai';
import { connectMcpServers, PLAYWRIGHT_ALLOWED } from './mcpClients';
import { createQaAgent, MAX_STEPS } from './qaAgent';

// Each generate() call is capped at MAX_STEPS; rounds only resume after a human approval
const MAX_ROUNDS = 5;

async function main(): Promise<void> {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error('GOOGLE_GENERATIVE_AI_API_KEY is missing in EX2/.env');
  }

  console.log('Connecting MCP servers (mcp-audit-server + Playwright)…');
  const mcp = await connectMcpServers();
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  try {
    // Tool set = our audit tools + only the read-only Playwright tools
    const auditTools = await mcp.audit.tools();
    const playwrightTools = await mcp.playwright.tools();
    const allowedBrowserTools = Object.fromEntries(
      Object.entries(playwrightTools).filter(([name]) => (PLAYWRIGHT_ALLOWED as readonly string[]).includes(name)),
    );
    const mcpTools: ToolSet = { ...auditTools, ...allowedBrowserTools };
    console.log(`Tools: ${Object.keys(mcpTools).join(', ')}, applyPatch (approval required)`);
    console.log(`Step cap: ${MAX_STEPS} per round, ${MAX_ROUNDS} rounds max\n`);

    const agent = createQaAgent(mcpTools);
    const messages: ModelMessage[] = [
      { role: 'user', content: 'Run the full QA audit described in your instructions and fix what you can.' },
    ];

    for (let round = 1; round <= MAX_ROUNDS; round++) {
      console.log(`=== Round ${round} ===`);
      // Approved patches from the previous round execute here; their real outcome is
      // printed by applyPatch itself as "[applyPatch] APPLIED / REJECTED"
      const result = await agent.generate({ messages });

      for (const step of result.steps) {
        for (const call of step.toolCalls) console.log(`  → tool: ${call.toolName}`);
      }
      if (result.text) console.log(`\n${result.text}\n`);

      messages.push(...result.responseMessages);

      // Collect pending human approvals (applyPatch)
      const approvals: { type: 'tool-approval-response'; approvalId: string; approved: boolean; reason: string }[] = [];
      for (const part of result.content) {
        if (part.type !== 'tool-approval-request' || part.isAutomatic) continue;
        console.log('\n--- Approval required ---');
        console.log(JSON.stringify(part.toolCall.input, null, 2).slice(0, 2000));
        const answer = await rl.question('Apply this change? (y/N) ');
        const approved = /^y(es)?$/i.test(answer.trim());

        // A rejection with a reason lets the agent correct itself instead of guessing again
        let reason = 'Approved by developer';
        if (!approved) {
          const why = (await rl.question('Why? (optional, sent to the agent) ')).trim();
          reason = why ? `Rejected by developer: ${why}` : 'Rejected by developer';
        }

        approvals.push({ type: 'tool-approval-response', approvalId: part.approvalId, approved, reason });
      }

      if (approvals.length === 0) break; // no pending approvals: the agent is done
      messages.push({ role: 'tool', content: approvals });
    }
  } finally {
    rl.close();
    await mcp.closeAll();
  }
}

main().catch((err: unknown) => {
  console.error('[agent] failed:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});