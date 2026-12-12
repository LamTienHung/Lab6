import { defineConfig } from 'vitest/config';

// Unit tests for the MCP tool logic and the approval-gated patch tool.
// No Gemini, Playwright or network access is needed.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // applyPatch may only write inside AUDIT_DIR; tests use a throwaway sandbox folder
    env: { AUDIT_DIR: '.tmp-tests' },
    // test files create/delete files in .tmp-tests; run them one after another
    fileParallelism: false,
  },
});