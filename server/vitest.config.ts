import { defineConfig } from 'vitest/config';
import swc from 'unplugin-swc';

export default defineConfig({
  plugins: [
    // Vitest's default esbuild transform strips TS decorator metadata,
    // which Nest's DI needs to resolve undecorated constructor params
    // (e.g. `private readonly auditLog: AuditLogService`). SWC preserves it.
    swc.vite({
      module: { type: 'es6' },
    }),
  ],
  test: {
    environment: 'node',
    globals: true,
    hookTimeout: 20000,
    testTimeout: 20000,
    setupFiles: ['./test/setup.ts'],
    include: ['**/*.spec.ts', '**/*.e2e-spec.ts'],
  },
});
