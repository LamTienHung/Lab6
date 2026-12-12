import { existsSync } from 'node:fs';
import path from 'node:path';
import { createMCPClient, type MCPClient } from '@ai-sdk/mcp';
import { StdioMCPTransport } from '@ai-sdk/mcp/mcp-stdio';
import { PROJECT_ROOT } from '../shared/walk';

// Spawn MCP servers with the current Node binary + a JS entry file.
// Avoids `npx` / `.cmd` shims, which Node refuses to spawn without a shell on Windows.
function nodeEntry(...segments: string[]): string {
  const file = path.join(PROJECT_ROOT, ...segments);
  if (!existsSync(file)) throw new Error(`MCP entry not found: ${file} (run npm install in EX2)`);
  return file;
}

export interface McpConnections {
  audit: MCPClient;
  playwright: MCPClient;
  closeAll: () => Promise<void>;
}

// Read-only browser tools the agent may use; everything else Playwright offers stays hidden
export const PLAYWRIGHT_ALLOWED = ['browser_navigate', 'browser_snapshot'] as const;

export async function connectMcpServers(): Promise<McpConnections> {
  // 1) Our custom MCP v2 audit server (Ex 2.1), run through tsx
  const audit = await createMCPClient({
    transport: new StdioMCPTransport({
      command: process.execPath,
      args: [nodeEntry('node_modules', 'tsx', 'dist', 'cli.mjs'), 'src/server/index.ts'],
      cwd: PROJECT_ROOT,
    }),
  });

  // 2) Playwright MCP: headless, isolated profile, accessibility-tree snapshots
  let playwright: MCPClient;
  try {
    playwright = await createMCPClient({
      transport: new StdioMCPTransport({
        command: process.execPath,
        args: [nodeEntry('node_modules', '@playwright', 'mcp', 'cli.js'), '--headless', '--isolated'],
        cwd: PROJECT_ROOT,
      }),
    });
  } catch (err) {
    await audit.close(); // do not leak the first child process
    throw err;
  }

  return {
    audit,
    playwright,
    closeAll: async () => {
      await Promise.allSettled([audit.close(), playwright.close()]);
    },
  };
}