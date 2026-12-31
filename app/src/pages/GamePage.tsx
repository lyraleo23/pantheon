import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { REPO_URL } from '../../site.config'
import { loadGame, peekGame } from '../data/catalog'
import type { Tier, Trophy } from '../data/types'
import { useAsync } from '../hooks/useAsync'
import { usePageMeta } from '../hooks/usePageMeta'
import { pickText, useLang, useMessages } from '../i18n'
import {
  setRevealSecrets,
  setShelf,
  shelfOf,
  toggleTrophy,
  useGameProgress,
} from '../store/progress'
import { getPrefs, STATUS_FILTERS, usePrefs, type StatusFilter } from '../store/prefs'
import { listStats, packProgress, platinumEarnedAt, platinumUnlocked } from '../lib/stats'
import { TIERS, TIER_ICON } from '../lib/labels'
import { DEFAULT_META, gameMeta } from '../lib/meta'
import { shortPlatforms } from '../lib/platforms'
import { ROUTES } from '../lib/routes'
import { normalize } from '../lib/format'
import { ProgressBar } from '../components/ProgressBar'
import { TrophyRow } from '../components/TrophyRow'
import { ChevronLeftIcon } from '../components/icons'

interface Filters {
  query: string
  status: StatusFilter
  tier: Tier | 'all'
  missable: boolean
}

/** Aberto pelo endereço, sem passar pelo catálogo: outra rota remonta a página. */
export function GamePage() {
  const { slug = '' } = useParams()
  return <GameView key={slug} slug={slug} />
}

function GameView({ slug }: { slug: string }) {
  const t = useMessages()
  const lang = useLang()
  const { data, error, loading } = useAsync(
    () => loadGame(slug),
    [slug],
    () => peekGame(slug),
  )
  usePageMeta(data ? gameMeta(data.game, data.trophies.length) : DEFAULT_META)
  const progress = useGameProgress(slug)
  const prefs = usePrefs()
  const reveal = progress.revealSecrets ?? prefs.revealSecrets

  // Trocar de jogo remonta a página, então a preferência vale a cada entrada.
  const [filters, setFilters] = useState<Filters>(() => ({
    query: '',
    status: getPrefs().defaultStatus,
    tier: 'all',
    missable: false,
  }))

  const patch = (change: Partial<Filters>) => setFilters((current) => ({ ...current, ...change }))

  const trophies = data?.trophies ?? []
  const baseIds = trophies.filter((x) => x.tier !== 'platinum').map((x) => x.id)
  const platinumOn = platinumUnlocked(baseIds, progress.earned)
  const stats = listStats(trophies, progress.earned)
  const shelf = shelfOf(progress)
  const hasSecrets =
    trophies.some((x) => x.secret) || (data?.dlc ?? []).some((p) => p.trophies.some((x) => x.secret))

  /** A Platina não vive no mapa salvo: a data dela é a do último troféu que faltava. */
  function earnedAt(trophy: Trophy): number | undefined {
    if (trophy.tier === 'platinum') return platinumEarnedAt(baseIds, progress.earned)
    return progress.earned[trophy.id]
  }

  function matches(trophy: Trophy): boolean {
    const got = earnedAt(trophy) !== undefined
    if (filters.status === 'earned' && !got) return false
    if (filters.status === 'pending' && got) return false
    if (filters.tier !== 'all' && trophy.tier !== filters.tier) return false
    if (filters.missable && !trophy.missable) return false

    if (filters.query) {
      const needle = normalize(filters.query)
      // Troféu secreto ainda oculto só casa pelo ID: buscar pelo nome dele
      // devolveria o spoiler que o modo oculto existe para evitar.
      const hidden = trophy.secret && !reveal && !got
      const haystack = hidden
        ? trophy.id
        : `${trophy.name} ${trophy.description} ${trophy.id}`
      if (!normalize(haystack).includes(needle)) return false
    }

    return true
  }

  function renderList(list: Trophy[]) {
    const visible = list.filter(matches)
    if (visible.length === 0) {
      return <p className="hint">{t.common.noTrophyMatch}</p>
    }
    return (
      <div className="trophy-list">
        {visible.map((trophy) => (
          <TrophyRow
            key={trophy.id}
            trophy={trophy}
            earnedAt={earnedAt(trophy)}
            derived={trophy.tier === 'platinum'}
            reveal={reveal}
            onToggle={() => toggleTrophy(slug, trophy.id)}
          />
        ))}
      </div>
    )
  }

  if (loading) {
    return (
      <>
        <Header title={t.common.loading} />
        <div className="page" />
      </>
    )
  }

  if (error || !data) {
    return (
      <>
        <Header title={t.game.notFound} />
        <div className="page">
          <div className="empty">
            <div className="empty__icon">⚠️</div>
            <p className="empty__title">{error ? t.game.failed : t.game.notFound}</p>
            <p className="hint">{t.game.notFoundHint}</p>
            <Link to={ROUTES.home} className="btn" style={{ marginTop: 12 }}>
              {t.notFound.action}
            </Link>
          </div>
        </div>
      </>
    )
  }

  const { game } = data
  const platforms = shortPlatforms(game.targetPlatform)
  const facts = [
    game.developer,
    game.releaseYear,
    game.genres?.map((g) => pickText(g.name, lang)).join(', '),
    game.estimatedDifficulty && t.game.difficulty(game.estimatedDifficulty),
    game.estimatedHours && `⏱️ ${game.estimatedHours}`,
  ].filter(Boolean)
  const report = `${REPO_URL}/issues/new?title=${encodeURIComponent(`[${game.title}] `)}`

  return (
    <>
      <Header title={game.title} subtitle={platforms} />

      <div className="page">
        <p className="hint" style={{ marginTop: 14 }}>
          {t.game.intro(game.title, platforms)}
        </p>
        <p className="hint">{facts.join(' · ')}</p>

        <section className="card">
          <ProgressBar progress={stats.overall} label={platinumOn ? t.game.platinumed : t.game.progress} />
          <div className="tier-stats">
            {TIERS.map((tier) => {
              const tierStats = stats.byTier[tier]
              if (tierStats.total === 0) return null
              return (
                <span
                  key={tier}
                  className={tierStats.complete ? 'tier-stat is-complete' : 'tier-stat'}
                  style={{ ['--tier' as string]: `var(--${tier})` }}
                  title={t.tier[tier]}
                >
                  {TIER_ICON[tier]} {tierStats.earned}/{tierStats.total}
                </span>
              )
            })}
          </div>

          {/* Platinado vai sozinho para Concluídos: não há lista para escolher. */}
          {platinumOn ? (
            <div className="row" style={{ marginTop: 12 }}>
              <span className="chip chip--platinum">{t.game.done}</span>
            </div>
          ) : (
            <div className="row row--between row--wrap" style={{ marginTop: 12, gap: 8 }}>
              {shelf === 'main' ? (
                <span className="chip chip--accent">{t.game.mainList}</span>
              ) : (
                <span className="chip">{t.game.backlog}</span>
              )}
              {/* Trocar de lista não mexe no progresso: só onde o jogo aparece. */}
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => setShelf(slug, shelf === 'main' ? 'backlog' : 'main')}
              >
                {shelf === 'main' ? t.game.toBacklog : t.common.addToMain}
              </button>
            </div>
          )}
        </section>

        <div className="stack" style={{ marginTop: 14 }}>
          <input
            className="input"
            type="search"
            placeholder={t.common.searchTrophy}
            aria-label={t.common.searchTrophy}
            value={filters.query}
            onChange={(event) => patch({ query: event.target.value })}
          />

          <div className="chip-grid">
            {STATUS_FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                className={filters.status === value ? 'chip-option is-active' : 'chip-option'}
                onClick={() => patch({ status: value })}
                aria-pressed={filters.status === value}
              >
                {t.status[value]}
              </button>
            ))}
          </div>

          <div className="chip-grid">
            {TIERS.map((tier) =>
              stats.byTier[tier].total === 0 ? null : (
                <button
                  key={tier}
                  type="button"
                  className={filters.tier === tier ? 'chip-option is-active' : 'chip-option'}
                  onClick={() => patch({ tier: filters.tier === tier ? 'all' : tier })}
                  title={t.tier[tier]}
                  aria-label={t.common.filterBy(t.tier[tier])}
                  aria-pressed={filters.tier === tier}
                >
                  {TIER_ICON[tier]}
                </button>
              ),
            )}
            {trophies.some((x) => x.missable) && (
              <button
                type="button"
                className={filters.missable ? 'chip-option is-active' : 'chip-option'}
                onClick={() => patch({ missable: !filters.missable })}
              >
                {t.common.missable}
              </button>
            )}
            {hasSecrets && (
              <button
                type="button"
                className={reveal ? 'chip-option is-active' : 'chip-option'}
                onClick={() => setRevealSecrets(slug, !reveal)}
                aria-pressed={reveal}
              >
                {t.common.revealSecrets}
              </button>
            )}
          </div>
        </div>

        <h2 className="section-title">{t.game.baseList}</h2>
        {renderList(trophies)}

        {(data.dlc ?? []).map((pack) => (
          <section key={pack.name}>
            {/* Regra 14: DLC tem contagem própria e não mexe na Platina. */}
            <h2 className="section-title">{t.game.dlc(pack.name)}</h2>
            <div style={{ marginBottom: 10 }}>
              <ProgressBar progress={packProgress(pack.trophies, progress.earned)} />
            </div>
            {renderList(pack.trophies)}
          </section>
        ))}

        <p className="hint" style={{ marginTop: 22 }}>
          {t.game.wrong}{' '}
          <a href={report} target="_blank" rel="noopener noreferrer">
            {t.game.reportList}
          </a>
        </p>
      </div>
    </>
  )
}

function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  const t = useMessages()
  return (
    <header className="header header--bordered">
      <Link to={ROUTES.home} className="btn back-btn" aria-label={t.common.back}>
        <ChevronLeftIcon />
      </Link>
      <div className="header__titles">
        <h1>{title}</h1>
        {subtitle && <p className="header__sub">{subtitle}</p>}
      </div>
    </header>
  )
}
