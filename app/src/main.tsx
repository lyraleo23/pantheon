import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, matchPath } from 'react-router-dom'
import { App, BASENAME } from './App'
import { loadCatalog, loadGame } from './data/catalog'
import { fromLegacyHash, gamePath, ROUTES } from './lib/routes'
import './styles/global.css'

const container = document.getElementById('root')
if (!container) throw new Error('Elemento #root não encontrado')

const base = BASENAME === '/' ? '' : BASENAME

// Favorito ou atalho de quando os endereços viviam depois do `#`.
const moved = fromLegacyHash(location.hash)
if (moved) history.replaceState(null, '', base + moved)

/** Os dados da página aberta, para ela nascer pronta no lugar do HTML pré-gerado. */
async function preload() {
  const path = location.pathname.slice(base.length)
  const slug = matchPath(gamePath(':slug'), path)?.params.slug
  if (slug) await loadGame(slug)
  else if (path === ROUTES.home) await loadCatalog()
}

// Sem HTML pré-gerado não há o que preservar: abre já, com o "carregando" do app.
if (container.childElementCount > 0) {
  // Falhou? Quem mostra o erro é a própria página.
  await preload().catch(() => {})
}

createRoot(container).render(
  <StrictMode>
    <BrowserRouter basename={BASENAME}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
