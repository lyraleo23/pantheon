#!/usr/bin/env node
/**
 * Transforma o app de uma página só em um arquivo HTML por endereço, com o
 * conteúdo já dentro. É o que buscadores e prévias de link leem, e o que faz a
 * hospedagem responder 200 em vez de 404 para um link direto.
 *
 * Roda no fim do build, depois do bundle do navegador (`dist/`) e do bundle de
 * `src/entry-server.tsx` (`dist-ssr/`). Também escreve 404, sitemap e robots.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const APP = dirname(dirname(fileURLToPath(import.meta.url)))
const DIST = join(APP, 'dist')
const readJson = (path) => JSON.parse(readFileSync(join(DIST, 'data', path), 'utf8'))

const server = await import(join(APP, 'dist-ssr', 'entry-server.js'))
const { ROUTES, ORIGIN, BASE } = server

const shell = readFileSync(join(DIST, 'shell.html'), 'utf8')
const TITLE = '<title>Pantheon</title>'
const ROOT = '<div id="root"></div>'
for (const slot of [TITLE, ROOT, '<!-- scripts/prerender.mjs']) {
  if (!shell.includes(slot)) throw new Error(`shell.html sem ${slot}: confira o index.html`)
}

const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const urlOf = (path) => ORIGIN + BASE.replace(/\/$/, '') + path

function html({ path, meta, body = '', index = true }) {
  const title = escape(meta.title)
  const description = escape(meta.description)
  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    ...(index
      ? [
          `<link rel="canonical" href="${urlOf(path)}" />`,
          `<meta property="og:type" content="website" />`,
          `<meta property="og:site_name" content="Pantheon" />`,
          `<meta property="og:title" content="${title}" />`,
          `<meta property="og:description" content="${description}" />`,
          `<meta property="og:url" content="${urlOf(path)}" />`,
          `<meta property="og:image" content="${urlOf('/og.png')}" />`,
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
          `<meta name="twitter:card" content="summary_large_image" />`,
        ]
      : [`<meta name="robots" content="noindex" />`]),
  ].join('\n    ')

  // Função no replace: em texto, "$" seria lido como referência.
  return shell
    .replace(/<!-- scripts\/prerender\.mjs.*?-->\s*/, '')
    .replace(TITLE, () => tags)
    .replace(ROOT, () => `<div id="root">${body}</div>`)
}

function write(file, content) {
  const target = join(DIST, file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, content)
}

const catalog = readJson('catalog.json')
server.primeCatalog(catalog)

const indexed = []
function page(path, options) {
  write(`${path.slice(1)}index.html`, html({ path, ...options }))
  if (options.index !== false) indexed.push(path)
}

for (const path of [ROUTES.home, ROUTES.about, ROUTES.privacy]) {
  page(path, { meta: server.pageMeta(path), body: server.render(path) })
}

for (const entry of catalog.games) {
  server.primeGame(entry.slug, readJson(`games/${entry.slug}.json`))
  const path = server.gamePath(entry.slug)
  const body = server.render(path)
  if (!body.includes('trophy-list')) throw new Error(`${path} saiu sem troféus`)
  page(path, { meta: server.gameMeta(entry, entry.total), body })
}

// Depende da data e do progresso de quem abre: o app monta na hora.
page(ROUTES.challenges, { meta: server.pageMeta(ROUTES.challenges) })
for (const path of [ROUTES.draw, ROUTES.pending, ROUTES.settings]) {
  page(path, { meta: server.pageMeta(path), index: false })
}

// A hospedagem serve o 404.html para endereço sem arquivo; o app diz o que houve.
write('404.html', html({ path: '/', meta: server.DEFAULT_META, index: false }))

write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexed.map((path) => `  <url><loc>${urlOf(path)}</loc></url>`).join('\n')}
</urlset>
`,
)
// Só vale na raiz de um domínio: em usuario.github.io/pantheon/ os robôs não leem.
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${urlOf('/sitemap.xml')}\n`)

console.log(`  🌐 ${indexed.length} páginas no sitemap, a partir de ${urlOf('/')}`)
