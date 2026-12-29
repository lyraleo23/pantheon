import { defineConfig } from 'vitest/config'

// Separado do vite.config.ts: os testes não precisam do PWA nem do base.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'] } })
