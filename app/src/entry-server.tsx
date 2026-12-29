import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { App, BASENAME } from './App'

/**
 * Usado só no build, por `scripts/prerender.mjs`: devolve o HTML de uma página,
 * como a vê quem chega pela primeira vez, para buscadores e prévias de link.
 */
export function render(path: string): string {
  return renderToString(
    <StaticRouter basename={BASENAME} location={(BASENAME === '/' ? '' : BASENAME) + path}>
      <App />
    </StaticRouter>,
  )
}

export { primeCatalog, primeGame } from './data/catalog'
export { DEFAULT_META, gameMeta, pageMeta } from './lib/meta'
export { gamePath, ROUTES } from './lib/routes'
export { BASE, ORIGIN } from '../site.config'
