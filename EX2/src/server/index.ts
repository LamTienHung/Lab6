import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { log } from '../shared/log';
import { PROJECT_ROOT } from '../shared/walk';
import { registerCheckEnvLeaks } from './tools/checkEnvLeaks';
import { registerAuditWcagButtons } from './tools/auditWcagButtons';
import { registerReadSource } from './tools/readSource';

// Custom MCP server (SDK v2, spec 2026-07-28) exposing web-dev audit tools over stdio.
// stdout is reserved for JSON-RPC frames; all diagnostics go through `log` (stderr).
function createServer(): McpServer {
  const server = new McpServer({ name: 'mcp-audit-server', version: '2.1.0' });
  registerCheckEnvLeaks(server);
  registerAuditWcagButtons(server);
  registerReadSource(server); // read-only: lets agents quote real code instead of guessing
  return server;
}

// serveStdio takes a factory and owns the transport
const handle = serveStdio(createServer);
log.info(`mcp-audit-server ready on stdio (root: ${PROJECT_ROOT})`);

// Unexpected failures are logged to stderr instead of printing to stdout
process.on('uncaughtException', (err) => log.error('uncaughtException', { message: err.message }));
process.on('unhandledRejection', (reason) => log.error('unhandledRejection', { reason: String(reason) }));

// Clean shutdown when the host closes the process
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    log.info(`${signal} received, closing server`);
    void Promise.resolve(handle.close()).finally(() => process.exit(0));
  });
}