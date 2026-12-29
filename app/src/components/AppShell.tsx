import { Link, NavLink, Outlet } from 'react-router-dom'
import { REPO_URL } from '../../site.config'
import { useMessages } from '../i18n'
import { ROUTES } from '../lib/routes'
import { ChecklistIcon, DiceIcon, SettingsIcon, TargetIcon, TrophyIcon } from './icons'
import { UpdateBar } from './UpdateBar'

const TABS = [
  { to: ROUTES.home, label: 'games', Icon: TrophyIcon },
  { to: ROUTES.draw, label: 'draw', Icon: DiceIcon },
  { to: ROUTES.pending, label: 'pending', Icon: ChecklistIcon },
  { to: ROUTES.challenges, label: 'challenges', Icon: TargetIcon },
  { to: ROUTES.settings, label: 'settings', Icon: SettingsIcon },
] as const

export function AppShell() {
  const t = useMessages()
  return (
    <div className="app">
      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <p className="footer__links">
          <Link to={ROUTES.about}>{t.footer.about}</Link>
          <Link to={ROUTES.privacy}>{t.footer.privacy}</Link>
          <a href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer">
            {t.footer.report}
          </a>
        </p>
        <p>{t.footer.disclaimer}</p>
      </footer>

      <UpdateBar />
      <nav className="tabbar" aria-label={t.nav.label}>
        <div className="tabbar__inner">
          {TABS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === ROUTES.home}
              className={({ isActive }) => (isActive ? 'tab is-active' : 'tab')}
            >
              <Icon />
              <span>{t.nav[label]}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
