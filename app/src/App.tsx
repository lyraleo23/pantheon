import { useEffect } from 'react'
import { Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { GamesPage } from './pages/GamesPage'
import { GamePage } from './pages/GamePage'
import { PendingPage } from './pages/PendingPage'
import { DrawPage } from './pages/DrawPage'
import { SettingsPage } from './pages/SettingsPage'
import { ChallengesPage } from './pages/ChallengesPage'
import { AboutPage, NotFoundPage, PrivacyPage } from './pages/InfoPage'
import { gamePath, ROUTES } from './lib/routes'

/** O roteador não entra com barra no fim do basename. */
export const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

/** Página nova começa no topo; ao voltar, o navegador repõe a rolagem sozinho. */
function ScrollToTop() {
  const { pathname } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    if (type !== 'POP') window.scrollTo(0, 0)
  }, [pathname, type])
  return null
}

/** Sem roteador: o navegador e a pré-geração do HTML usam um diferente cada um. */
export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<AppShell />}>
          <Route path={ROUTES.home} element={<GamesPage />} />
          <Route path={gamePath(':slug')} element={<GamePage />} />
          <Route path={ROUTES.draw} element={<DrawPage />} />
          <Route path={ROUTES.pending} element={<PendingPage />} />
          <Route path={ROUTES.challenges} element={<ChallengesPage />} />
          <Route path={ROUTES.settings} element={<SettingsPage />} />
          <Route path={ROUTES.about} element={<AboutPage />} />
          <Route path={ROUTES.privacy} element={<PrivacyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}
