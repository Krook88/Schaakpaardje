import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  // De app laat JSX aan Next over (tsconfig: preserve); de tests hebben het zelf nodig.
  esbuild: { jsx: 'automatic' },
  test: { globals: true, environment: 'node', include: ['tests/**/*.test.ts'] },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
