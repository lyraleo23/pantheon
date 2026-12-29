import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { REPO_URL } from '../../site.config'
import { usePageMeta } from '../hooks/usePageMeta'
import { useMessages } from '../i18n'
import { DEFAULT_META, pageMeta } from '../lib/meta'
import { ROUTES } from '../lib/routes'

interface Section {
  title: string
  paragraphs: string[]
}

/** Página só de texto, como Sobre e Privacidade. */
function InfoPage({
  title,
  sections,
  children,
}: {
  title: string
  sections: Section[]
  children?: ReactNode
}) {
  return (
    <>
      <header className="header">
        <div className="header__titles">
          <h1>{title}</h1>
        </div>
      </header>
      <div className="page prose">
        {sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </section>
        ))}
        {children}
      </div>
    </>
  )
}

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

export function AboutPage() {
  const t = useMessages().about
  usePageMeta(pageMeta(ROUTES.about))
  return (
    <InfoPage title={t.title} sections={t.sections}>
      <p>
        <External href={`${REPO_URL}/blob/main/rules/pantheon_rules_v2.md`}>{t.rules}</External>
      </p>
      <h2>{t.contact}</h2>
      <p>{t.contactText}</p>
      <p>
        <External href={`${REPO_URL}/issues`}>{t.contactAction}</External>
      </p>
    </InfoPage>
  )
}

export function PrivacyPage() {
  const t = useMessages().privacy
  usePageMeta(pageMeta(ROUTES.privacy))
  return (
    <InfoPage title={t.title} sections={t.sections}>
      <p>
        <External href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
          {t.hostLink}
        </External>
      </p>
      <p className="hint">{t.updated}</p>
    </InfoPage>
  )
}

export function NotFoundPage() {
  const t = useMessages().notFound
  usePageMeta(DEFAULT_META)
  return (
    <div className="page">
      <div className="empty">
        <div className="empty__icon">🏛️</div>
        <h1 className="empty__title">{t.title}</h1>
        <p className="hint">{t.text}</p>
        <Link to={ROUTES.home} className="btn" style={{ marginTop: 12 }}>
          {t.action}
        </Link>
      </div>
    </div>
  )
}
