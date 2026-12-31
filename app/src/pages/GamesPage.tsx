import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { CatalogEntry, GenreTag } from '../data/types'
import { useCatalog } from '../hooks/useCatalog'
import { usePageMeta } from '../hooks/usePageMeta'
import { pickText, useLang, useMessages } from '../i18n'
import { useProgress, shelfOf, EMPTY_GAME, type Shelf } from '../store/progress'
import { catalogProgress, platinumEarnedAt, type Progress } from '../lib/stats'
import { PLATFORMS, matchesPlatforms, shortPlatforms } from '../lib/platforms'
import { DEFAULT_META } from '../lib/meta'
import { gamePath, ROUTES } from '../lib/routes'
import { normalize } from '../lib/format'
import { ProgressBar } from '../components/ProgressBar'

/**
 * Concluídos não é uma lista que se escolhe: o jogo platinado aparece lá sozinho
 * e, se perder a Platina, volta para a principal ou o backlog, onde estava.
 */
type Place = Shelf | 'done'

/** "Todos" é o catálogo inteiro: é onde cai quem chega sem ter escolhido nada. */
type Tab = Place | 'all'

type SortKey = 'progress' | 'title'

const SORTS: SortKey[] = ['progress', 'title']

const TABS: Tab[] = ['all', 'main', 'backlog', 'done']

interface View {
  shelf: Tab
  sort: SortKey
  /** IDs de `PLATFORMS`. Vazio = todos. */
  platforms: string[]
  /**
   * IDs de gênero ou tema (`schema/genres.json`). O jogo precisa ter todos: cada
   * um a mais estreita a lista, como "RPG" + "Por turnos". Vazio = todos.
   */
  genres: string[]
}

const DEFAULT_VIEW: View = { shelf: 'all', sort: 'progress', platforms: [], genres: [] }

/**
 * Abrir um jogo desmonta esta página: sem guardar a vista, voltar dele zeraria
 * aba, ordenação e filtros. É só como você gosta de ver, então fica fora do backup.
 */
const VIEW_KEY = 'pantheon-games-view-v1'

/**
 * A busca sobrevive a abrir um jogo e voltar, mas não a fechar o app: um filtro
 * esquecido de ontem esconderia jogos sem você perceber.
 */
const QUERY_KEY = 'pantheon-games-query-v1'

function loadQuery(): string {
  try {
    return sessionStorage.getItem(QUERY_KEY) ?? ''
  } catch {
    return ''
  }
}

function loadView(): View {
  try {
    const parsed = JSON.parse(localStorage.getItem(VIEW_KEY) ?? 'null') as Partial<View> | null
    if (!parsed || typeof parsed !== 'object') return DEFAULT_VIEW
    // Campo por campo: um valor que não reconhecemos volta ao padrão sozinho.
    return {
      shelf: TABS.find((tab) => tab === parsed.shelf) ?? DEFAULT_VIEW.shelf,
      sort: parsed.sort === 'title' ? 'title' : 'progress',
      platforms: Array.isArray(parsed.platforms)
        ? parsed.platforms.filter((id) => PLATFORMS.some((p) => p.id === id))
        : [],
      // Quem não existe mais no catálogo é descartado na hora de filtrar.
      genres: Array.isArray(parsed.genres)
        ? parsed.genres.filter((id): id is string => typeof id === 'string')
        : [],
    }
  } catch {
    // Storage corrompido ou bloqueado não pode impedir a página de abrir.
    return DEFAULT_VIEW
  }
}

interface Item {
  entry: CatalogEntry
  progress: Progress
  tab: Place
  /** Quando a Platina acendeu. Só existe nos concluídos. */
  completedAt?: number
}

/** Gêneros e temas do jogo, na ordem em que a lista os traz. */
function tagsOf(entry: CatalogEntry): GenreTag[] {
  return [...(entry.genres ?? []), ...(entry.themes ?? [])]
}

function byTitle(a: Item, b: Item): number {
  return a.entry.title.localeCompare(b.entry.title, 'en')
}

/**
 * O mais perto da Platina vem antes, e o que já chegou lá vai para o fim: só em
 * "Todos" os dois se misturam. `earned` desempata o arredondamento: 1 de
 * 300 dá 0%, e mesmo assim é um jogo em andamento, não um que nem começou.
 */
function byProgress(a: Item, b: Item): number {
  return (
    Number(a.progress.complete) - Number(b.progress.complete) ||
    b.progress.percent - a.progress.percent ||
    b.progress.earned - a.progress.earned ||
    byTitle(a, b)
  )
}

/** Nos concluídos todo mundo está em 100%: o progresso vira "a Platina mais recente". */
function byCompletion(a: Item, b: Item): number {
  return (b.completedAt ?? 0) - (a.completedAt ?? 0) || byTitle(a, b)
}

export function GamesPage() {
  const t = useMessages()
  const lang = useLang()
  usePageMeta(DEFAULT_META)
  const { games: entries, error, loading } = useCatalog()
  const state = useProgress()

  const [view, setView] = useState<View>(loadView)
  const patch = (change: Partial<View>) => setView((current) => ({ ...current, ...change }))

  const [query, setQuery] = useState(loadQuery)
  const [genresOpen, setGenresOpen] = useState(false)

  useEffect(() => {
    try {
      sessionStorage.setItem(QUERY_KEY, query)
    } catch {
      // Sem storage: a busca vale só enquanto a página está aberta.
    }
  }, [query])

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, JSON.stringify(view))
    } catch {
      // Modo privado do Safari e afins: a vista vale só nesta sessão.
    }
  }, [view])

  const games: Item[] = entries.map((entry) => {
    const game = state.games[entry.slug] ?? EMPTY_GAME
    const progress = catalogProgress(entry, game)
    if (!progress.complete) return { entry, progress, tab: shelfOf(game) }
    return {
      entry,
      progress,
      tab: 'done',
      completedAt: platinumEarnedAt(entry.trophyIds, game.earned),
    }
  })

  /** Sem nada marcado nem escolhido: ainda precisa saber onde caiu. */
  const isNew = Object.keys(state.games).length === 0
  const platinums = games.filter((g) => g.progress.complete).length
  const earned = games.reduce((sum, g) => sum + g.progress.earned, 0)
  const total = games.reduce((sum, g) => sum + g.progress.total, 0)

  // Só vira chip o gênero que algum jogo do catálogo tem.
  const present = new Map<string, { tag: GenreTag; theme: boolean }>()
  for (const { entry } of games) {
    for (const tag of entry.genres ?? []) present.set(tag.id, { tag, theme: false })
    for (const tag of entry.themes ?? []) present.set(tag.id, { tag, theme: true })
  }
  const picked = view.genres.filter((id) => present.has(id))
  const nameOf = (id: string) => pickText(present.get(id)!.tag.name, lang)
  const hasAll = (g: Item, ids: string[]) => {
    const own = tagsOf(g.entry).map((tag) => tag.id)
    return ids.every((id) => own.includes(id))
  }
  const toggleGenre = (id: string) =>
    patch({
      genres: picked.includes(id) ? picked.filter((v) => v !== id) : [...picked, id],
    })

  const needle = normalize(query.trim())
  const matches = (g: Item) =>
    matchesPlatforms(g.entry.targetPlatform, view.platforms) &&
    hasAll(g, picked) &&
    (!needle || normalize(g.entry.title).includes(needle))

  const isOn = (g: Item, tab: Tab) => tab === 'all' || g.tab === tab
  const onTab = games.filter((g) => isOn(g, view.shelf))
  // A busca olha só a aba aberta; o que ela achar nas outras vira atalho no vazio.
  const elsewhere = needle
    ? TABS.filter((tab) => tab !== view.shelf && tab !== 'all')
        .map((tab) => ({ tab, count: games.filter((g) => isOn(g, tab) && matches(g)).length }))
        .filter(({ count }) => count > 0)
    : []
  const visible = onTab
    .filter(matches)
    .sort(view.sort === 'title' ? byTitle : view.shelf === 'done' ? byCompletion : byProgress)

  // Cada chip diz quantos jogos sobram se ele for marcado, contando aba, busca e os
  // outros filtros. O que zeraria a lista não aparece; o já marcado fica sempre.
  const facets = [...present.values()]
    .map(({ tag, theme }) => ({
      id: tag.id,
      theme,
      name: pickText(tag.name, lang),
      on: picked.includes(tag.id),
      count: picked.includes(tag.id)
        ? visible.length
        : onTab.filter((g) => matches(g) && hasAll(g, [tag.id])).length,
    }))
    .filter((f) => f.on || f.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, lang))

  // Só os consoles que algum jogo do catálogo tem viram chip.
  const platformsPresentes = PLATFORMS.filter((p) =>
    games.some((g) => matchesPlatforms(g.entry.targetPlatform, [p.id])),
  )

  return (
    <>
      <header className="header">
        <div className="header__titles">
          <h1>🏛️ Pantheon</h1>
          <p className="header__sub">
            {loading
              ? t.common.loading
              : isNew
                ? t.home.summaryNew(games.length, total)
                : t.home.summary(games.length, earned, total, platinums)}
          </p>
        </div>
      </header>

      <div className="page page--wide">
        {!loading && isNew && (
          <section className="hero">
            <h2 className="hero__title">{t.home.heroTitle}</h2>
            <p className="hero__text">{t.home.heroText}</p>
            <p className="hero__text">
              <b>{t.home.heroPoints}</b> <Link to={ROUTES.about}>{t.home.heroLink}</Link>
            </p>
          </section>
        )}

        {error && (
          <div className="empty">
            <div className="empty__icon">⚠️</div>
            <p className="empty__title">{t.home.failed}</p>
            <p className="hint">{error.message}</p>
          </div>
        )}

        {!loading && !error && games.length === 0 && (
          <div className="empty">
            <div className="empty__icon">🏛️</div>
            <p className="empty__title">{t.home.empty}</p>
          </div>
        )}

        {!loading && !error && games.length > 0 && (
          <div className="stack">
            <input
              className="input"
              type="search"
              placeholder={t.home.search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={t.home.search}
            />

            <div className="segmented" role="group" aria-label={t.home.tabsLabel}>
              {TABS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={view.shelf === value ? 'segmented__option is-active' : 'segmented__option'}
                  onClick={() => patch({ shelf: value })}
                  aria-pressed={view.shelf === value}
                >
                  <span>{t.home.tabs[value]}</span>
                  <span className="segmented__count">
                    {/* Buscando, a contagem mostra onde estão os resultados. */}
                    {
                      games.filter(
                        (g) => isOn(g, value) && (!needle || normalize(g.entry.title).includes(needle)),
                      ).length
                    }
                  </span>
                </button>
              ))}
            </div>

            <div className="chip-grid">
              {SORTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={view.sort === value ? 'chip-option is-active' : 'chip-option'}
                  onClick={() => patch({ sort: value })}
                  aria-pressed={view.sort === value}
                >
                  {value === 'title'
                    ? t.home.sortTitle
                    : view.shelf === 'done'
                      ? t.home.sortRecent
                      : t.home.sortProgress}
                </button>
              ))}
            </div>

            <div className="chip-grid">
              {platformsPresentes.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  className={view.platforms.includes(id) ? 'chip-option is-active' : 'chip-option'}
                  onClick={() =>
                    patch({
                      platforms: view.platforms.includes(id)
                        ? view.platforms.filter((v) => v !== id)
                        : [...view.platforms, id],
                    })
                  }
                  aria-pressed={view.platforms.includes(id)}
                >
                  🕹️ {label}
                </button>
              ))}
            </div>

            {present.size > 0 && (
              <div className="chip-grid">
                <button
                  type="button"
                  className={genresOpen || picked.length > 0 ? 'chip-option is-active' : 'chip-option'}
                  onClick={() => setGenresOpen(!genresOpen)}
                  aria-expanded={genresOpen}
                  aria-controls="genre-filter"
                >
                  🏷️ {t.home.genres}
                  {picked.length > 0 && ` · ${picked.length}`} {genresOpen ? '▴' : '▾'}
                </button>
                {!genresOpen &&
                  picked.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className="chip-option is-active"
                      onClick={() => toggleGenre(id)}
                      aria-label={t.home.removeGenre(nameOf(id))}
                    >
                      {nameOf(id)} ✕
                    </button>
                  ))}
                {picked.length > 0 && (
                  <button type="button" className="chip-option" onClick={() => patch({ genres: [] })}>
                    {t.home.clearGenres}
                  </button>
                )}
              </div>
            )}

            {genresOpen && (
              <div id="genre-filter" className="stack" style={{ gap: 8 }}>
                {[false, true].map((theme) => {
                  const group = facets.filter((f) => f.theme === theme)
                  if (group.length === 0) return null
                  return (
                    <div key={String(theme)} className="stack" style={{ gap: 6 }}>
                      {theme && <p className="hint" style={{ margin: 0 }}>{t.home.themes}</p>}
                      <div className="chip-grid" role="group" aria-label={theme ? t.home.themes : t.home.genres}>
                        {group.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            className={f.on ? 'chip-option is-active' : 'chip-option'}
                            onClick={() => toggleGenre(f.id)}
                            aria-pressed={f.on}
                          >
                            {f.name} · {f.count}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {!loading && !error && games.length > 0 && visible.length === 0 && (
          <div className="empty">
            {onTab.length > 0 || elsewhere.length > 0 ? (
              <>
                <div className="empty__icon">🔍</div>
                <p className="empty__title">
                  {needle ? t.home.noneSearch : t.home.noneFilter}
                </p>
                {picked.length > 0 && (
                  <button
                    type="button"
                    className="btn"
                    style={{ marginTop: 12 }}
                    onClick={() => patch({ genres: [] })}
                  >
                    {t.home.clearGenres}
                  </button>
                )}
                {elsewhere.length > 0 && (
                  <div className="chip-grid" style={{ justifyContent: 'center', marginTop: 8 }}>
                    {elsewhere.map(({ tab, count }) => (
                      <button
                        key={tab}
                        type="button"
                        className="chip-option"
                        onClick={() => patch({ shelf: tab })}
                      >
                        {t.home.tabs[tab]} · {count}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : view.shelf === 'done' ? (
              <>
                <div className="empty__icon">💎</div>
                <p className="empty__title">{t.home.noneDone}</p>
                <p className="hint">{t.home.noneDoneHint}</p>
              </>
            ) : view.shelf === 'main' ? (
              <>
                <div className="empty__icon">📚</div>
                <p className="empty__title">{t.home.noneMain}</p>
                <p className="hint">
                  {t.home.noneMainHint}
                </p>
                <button
                  type="button"
                  className="btn"
                  style={{ marginTop: 12 }}
                  onClick={() => patch({ shelf: 'all' })}
                >
                  {t.home.noneMainAction}
                </button>
              </>
            ) : (
              <>
                <div className="empty__icon">⭐</div>
                <p className="empty__title">{t.home.noneBacklog}</p>
                <p className="hint">{t.home.noneBacklogHint}</p>
              </>
            )}
          </div>
        )}

        <div className="game-grid">
          {visible.map(({ entry, progress }) => (
            <Link
              key={entry.slug}
              to={gamePath(entry.slug)}
              className={progress.complete ? 'game-card is-platinum' : 'game-card'}
            >
              <div className="row row--between">
                <span className="game-card__title">{entry.title}</span>
                {progress.complete && (
                  <span className="chip chip--platinum" title={t.home.platinumEarned}>
                    💎
                  </span>
                )}
              </div>

              <p className="game-card__meta">{shortPlatforms(entry.targetPlatform)}</p>
              {(entry.genres?.length ?? 0) > 0 && (
                <p className="game-card__genres">
                  {entry.genres!.map((tag) => pickText(tag.name, lang)).join(' · ')}
                </p>
              )}

              {entry.dlcPacks > 0 && (
                <div className="chip-grid" style={{ marginTop: 8 }}>
                  <span className="chip">{t.home.dlc(entry.dlcTotal)}</span>
                </div>
              )}

              <div className="game-card__bar">
                <ProgressBar progress={progress} />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  )
}
