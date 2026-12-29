import { copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { BASE } from './site.config'

const file = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig(({ command, isPreview, isSsrBuild }) => ({
  // O preview também precisa do base, senão testa uma configuração diferente
  // da que vai para o ar. Só o dev server fica na raiz.
  base: command === 'build' || isPreview ? BASE : '/',
  build: { target: 'es2022' },
  resolve: isSsrBuild
    ? { alias: { 'virtual:pwa-register/react': file('./src/pwa-stub.ts') } }
    : undefined,
  plugins: [
    react(),
    !isSsrBuild && {
      // O index.html vira a página inicial pré-gerada (scripts/prerender.mjs). O
      // app offline precisa do original, vazio, que serve para qualquer endereço.
      name: 'pantheon-shell',
      writeBundle: () => copyFileSync(file('./dist/index.html'), file('./dist/shell.html')),
    },
    !isSsrBuild && VitePWA({
      // Versão nova espera a pessoa tocar em "Atualizar" (components/UpdateBar).
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '.',
        name: 'Pantheon',
        short_name: 'Pantheon',
        description: 'Custom trophy lists for games that have no achievements.',
        lang: 'en',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0d0f13',
        theme_color: '#0d0f13',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'pwa-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // O json entra no precache porque é onde moram as listas: sem ele o
        // app abre offline e não encontra troféu nenhum.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,json}'],
        globIgnores: ['index.html', 'og.png'],
        navigateFallback: 'shell.html',
        // Endereço com extensão é arquivo, como o sitemap.xml, não página.
        navigateFallbackDenylist: [/\.\w+$/],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
}))
