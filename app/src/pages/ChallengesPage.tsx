import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadChallenges, peekChallenges } from '../data/catalog'
import type {
  Challenge,
  ChallengeLevel,
  ChallengeSuggestions,
  Trophy,
  TrophyList,
} from '../data/types'
import { useAsync } from '../hooks/useAsync'
import { useLists } from '../hooks/useCatalog'
import { usePageMeta } from '../hooks/usePageMeta'
import { pickText, useLang, useMessages } from '../i18n'
import {
  EMPTY_GAME,
  resumeChallenge,
  revealToggle,
  setChallengeReveal,
  shelfOf,
  stopResume,
  toggleIgnored,
  toggleTrophy,
  trophyKey,
  useProgress,
  type GameProgress,
  type ProgressState,
  type ResumeWindow,
} from '../store/progress'
import { usePrefs } from '../store/prefs'
import { platinumUnlocked } from '../lib/stats'
import {
  countDone,
  earnedInWindows,
  endOfMonth,
  inWindows,
  isConcluded,
  monthLabel,
  monthWindow,
  openResume,
  windowsOf,
} from '../lib/challenges'
import { formatDate, formatDay } from '../lib/format'
import { pageMeta } from '../lib/meta'
import { gamePath, ROUTES } from '../lib/routes'
import { TrophyRow } from '../components/TrophyRow'
import { Modal } from '../components/Modal'
import { ArrowUpRightIcon, ChevronDownIcon, EyeIcon, EyeOffIcon } from '../components/icons'

const LEVELS: { key: ChallengeLevel; icon: string }[] = [
  { key: 'mortal', icon: '🗿' },
  { key: 'heroi', icon: '🛡️' },
  { key: 'divino', icon: '⚡' },
]

/**
 * Qual dos desafios do mês está aberto. Abrir um jogo pelo desafio desmonta a
 * página, e voltar dele não pode cair em outro desafio. Fica fora do backup.
 */
const PICK_KEY = 'pantheon-challenge-pick-v1'

function loadPick(): string | undefined {
  try {
    return localStorage.getItem(PICK_KEY) ?? undefined
  } catch {
    return undefined
  }
}

/**
 * Qual aba está aberta. Abrir um jogo a partir de um desafio desmonta a página,
 * e voltar não pode jogar a pessoa de volta para os ativos. Fica fora do backup.
 */
type Tab = 'active' | 'unfinished' | 'upcoming' | 'finished'

const TABS: Tab[] = ['active', 'unfinished', 'upcoming', 'finished']

const TAB_KEY = 'pantheon-challenge-tab-v1'

function loadTab(): Tab {
  try {
    return TABS.find((tab) => tab === localStorage.getItem(TAB_KEY)) ?? 'active'
  } catch {
    return 'active'
  }
}

/**
 * Jogos com a lista aberta, por desafio. Começa tudo recolhido para o desafio
 * caber na tela como um índice de jogos; voltar de um jogo não pode fechar o
 * que estava aberto. Também fica fora do backup.
 */
const OPEN_KEY = 'pantheon-challenge-open-v1'

function readOpen(): Record<string, unknown> {
  try {
    const parsed = JSON.parse(localStorage.getItem(OPEN_KEY) ?? '{}') as unknown
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

function loadOpen(challengeId: string): string[] {
  const slugs = readOpen()[challengeId]
  return Array.isArray(slugs) ? slugs.filter((s): s is string => typeof s === 'string') : []
}

function saveOpen(challengeId: string, slugs: string[]) {
  try {
    localStorage.setItem(OPEN_KEY, JSON.stringify({ ...readOpen(), [challengeId]: slugs }))
  } catch {
    // Modo privado do Safari e afins: vale só nesta sessão.
  }
}

function levelReached(c: Challenge, done: number) {
  return [...LEVELS].reverse().find((l) => done >= c.levels[l.key])
}

/**
 * Mesmo critério do sorteio: jogo platinado mora em Concluídos, não no backlog,
 * então o DLC que sobrou dele continua sendo indicado.
 */
function onBacklog(list: TrophyList, game: GameProgress): boolean {
  if (shelfOf(game) !== 'backlog') return false
  const base = list.trophies.filter((x) => x.tier !== 'platinum').map((t) => t.id)
  return !platinumUnlocked(base, game.earned)
}

function LevelTrack({
  challenge,
  done,
  resumed,
}: {
  challenge: Challenge
  done: number
  resumed?: boolean
}) {
  const t = useMessages()
  const goal = challenge.levels.divino
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="bar__label">
        <span>
          {challenge.countBy === 'complete'
            ? t.challenges.completed(done, Boolean(resumed))
            : t.challenges.earned(done, Boolean(resumed))}
        </span>
        <span>
          {done}/{goal}
        </span>
      </div>
      <div className={done >= goal ? 'bar bar--complete' : 'bar'}>
        <div className="bar__fill" style={{ width: `${Math.min(100, (done / goal) * 100)}%` }} />
      </div>
      <div className="chip-grid">
        {LEVELS.map(({ key, icon }) => (
          <span
            key={key}
            className={done >= challenge.levels[key] ? 'chip-option is-active' : 'chip-option'}
          >
            {icon} {t.level[key]} · {challenge.levels[key]}
          </span>
        ))}
      </div>
    </div>
  )
}

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/**
 * Jogos fora do catálogo indicados para o tema, do mais barato ao mais caro.
 * Preço muda: a data da conferência fica à vista. Os preços são da eShop brasileira,
 * então só aparecem em português; em inglês fica a indicação do jogo.
 */
function Suggestions({ suggestions }: { suggestions: ChallengeSuggestions }) {
  const t = useMessages()
  const lang = useLang()
  const { pricesChecked } = t.challenges
  const cheapest = (g: ChallengeSuggestions['games'][number]) =>
    Math.min(...g.prices.map((p) => p.brl), Infinity)
  const games = [...suggestions.games].sort((a, b) => cheapest(a) - cheapest(b))
  return (
    <div className="stack" style={{ gap: 8 }}>
      <h3 className="section-title" style={{ margin: 0 }}>
        {t.challenges.suggested}
      </h3>
      {pricesChecked && (
        <p className="hint" style={{ margin: 0 }}>
          {pricesChecked(formatDay(suggestions.checkedAt, t.locale))}
        </p>
      )}
      {games.map((g) => (
        <div key={g.title} className="card" style={{ padding: 12 }}>
          <b>{g.title}</b>
          {g.genre && <span className="hint"> · {pickText(g.genre, lang)}</span>}
          {g.metacritic && (
            <>
              <span className="hint"> · </span>
              <a
                className="hint"
                href={g.metacritic.url}
                target="_blank"
                rel="noopener noreferrer"
                title={t.challenges.metacritic}
              >
                Metacritic {g.metacritic.score}
              </a>
            </>
          )}
          {g.why && (
            <p className="hint" style={{ margin: '4px 0 0' }}>
              {pickText(g.why, lang)}
            </p>
          )}
          {pricesChecked && <div className="chip-grid" style={{ marginTop: 8 }}>
            {g.prices.map((p) => (
              <a
                key={p.store}
                className="chip-option"
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {p.store} · {BRL.format(p.brl)}
                {p.regularBrl !== undefined && p.regularBrl > p.brl && (
                  <s className="hint"> {BRL.format(p.regularBrl)}</s>
                )}
              </a>
            ))}
          </div>}
        </div>
      ))}
    </div>
  )
}

export function ChallengesPage() {
  const t = useMessages()
  const lang = useLang()
  usePageMeta(pageMeta(ROUTES.challenges))
  const progress = useProgress()
  const { lists = [], ...listState } = useLists()
  const challengeState = useAsync(loadChallenges, [], peekChallenges)
  const loading = listState.loading || challengeState.loading
  const error = listState.error ?? challengeState.error

  const [pick, setPick] = useState(loadPick)

  useEffect(() => {
    if (pick === undefined) return
    try {
      localStorage.setItem(PICK_KEY, pick)
    } catch {
      // Modo privado do Safari e afins: a escolha vale só nesta sessão.
    }
  }, [pick])

  const [confirming, setConfirming] = useState<Challenge>()
  const [tab, setTab] = useState(loadTab)

  useEffect(() => {
    try {
      localStorage.setItem(TAB_KEY, tab)
    } catch {
      // Sem storage: a aba vale só enquanto a página está aberta.
    }
  }, [tab])

  const challenges =
    loading || error
      ? []
      : (challengeState.data ?? [])
  const now = Date.now()
  const current = challenges.filter((c) => {
    const { from, to } = monthWindow(c)
    return now >= from && now < to
  })
  const upcoming = challenges.filter((c) => monthWindow(c).from > now)
  const past = challenges.filter((c) => monthWindow(c).to <= now)

  // Retomado conta como ativo enquanto o período corre e o Divino não chega.
  // Chegando, ele volta para os anteriores como concluído e libera o próximo.
  const resumedNow = past.filter((c) => openResume(c, progress, now) && !isConcluded(c, progress))
  const active = [...current, ...resumedNow]
  // Mês sem desafio também libera: não há nada do mês para deixar de lado.
  const unlocked = !loading && active.every((c) => isConcluded(c, progress))
  // Inacabado: passou sem chegar ao Divino e não está retomado agora (esse fica nos ativos).
  const resumable = past.filter(
    (c) => !isConcluded(c, progress) && !openResume(c, progress, now),
  )
  const finished = past.filter((c) => isConcluded(c, progress))
  const counts: Record<Tab, number> = {
    active: active.length,
    unfinished: resumable.length,
    upcoming: upcoming.length,
    finished: finished.length,
  }
  // "Em breve" só existe quando há desafio marcado para depois.
  const tabs = TABS.filter((value) => value !== 'upcoming' || upcoming.length > 0)
  const shown = tabs.includes(tab) ? tab : 'active'

  // Escolha de um mês que já passou não vale para o seguinte: volta ao primeiro.
  const open = active.find((c) => c.id === pick) ?? active[0]

  function confirmResume() {
    if (!confirming) return
    resumeChallenge(confirming.id, endOfMonth(Date.now()))
    setPick(confirming.id)
    setConfirming(undefined)
    setTab('active')
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      <header className="header">
        <div className="header__titles">
          <h1>{t.challenges.title}</h1>
          <p className="header__sub">
            {loading
              ? t.common.loading
              : active.length > 1
                ? t.challenges.manyActive(active.length)
                : current.length
                  ? t.challenges.monthActive
                  : resumedNow.length
                    ? t.challenges.resumedActive
                    : t.challenges.noneActive}
          </p>
        </div>
      </header>

      <div className="page">
        {error && (
          <div className="empty">
            <div className="empty__icon">⚠️</div>
            <p className="empty__title">{t.challenges.failed}</p>
            <p className="hint">{error.message}</p>
          </div>
        )}

        {!loading && !error && challenges.length === 0 && (
          <div className="empty">
            <div className="empty__icon">🎯</div>
            <p className="empty__title">{t.challenges.empty}</p>
            <p className="hint">{t.challenges.emptyHint}</p>
          </div>
        )}

        {!loading && !error && challenges.length > 0 && (
          <div className="segmented" role="group" aria-label={t.challenges.tabsLabel} style={{ marginBottom: 12 }}>
            {tabs.map((value) => (
              <button
                key={value}
                type="button"
                className={shown === value ? 'segmented__option is-active' : 'segmented__option'}
                onClick={() => setTab(value)}
                aria-pressed={shown === value}
              >
                <span className="segmented__label">{t.challenges.tabs[value]}</span>
                <span className="segmented__count">{counts[value]}</span>
              </button>
            ))}
          </div>
        )}

        {shown === 'active' && unlocked && resumable.length > 0 && (
          <div className="card stack" style={{ marginBottom: 12 }}>
            <div>
              <b>{current.length ? t.challenges.monthDone : t.challenges.noneNow}</b>
              <p className="hint" style={{ margin: '4px 0 0' }}>
                {current.length ? t.challenges.allDivine : ''}
                {t.challenges.resumeHint}
              </p>
            </div>
            <div>
              <button
                type="button"
                className="btn btn--sm btn--primary"
                onClick={() => {
                  setTab('unfinished')
                  window.scrollTo({ top: 0 })
                }}
              >
                {t.challenges.choose}
              </button>
            </div>
          </div>
        )}

        {shown === 'active' && !loading && !error && challenges.length > 0 && active.length === 0 &&
          !(unlocked && resumable.length > 0) && (
            <div className="empty">
              <div className="empty__icon">🎯</div>
              <p className="empty__title">{t.challenges.noneActive}</p>
              <p className="hint">{t.challenges.noneActiveHint}</p>
            </div>
          )}

        {shown === 'active' && active.length > 1 && (
          <div className="segmented" style={{ marginBottom: 12 }}>
            {active.map((c) => {
              const done = countDone(c, progress)
              const level = levelReached(c, done)
              return (
                <button
                  key={c.id}
                  type="button"
                  className={c === open ? 'segmented__option is-active' : 'segmented__option'}
                  onClick={() => setPick(c.id)}
                  aria-pressed={c === open}
                  title={pickText(c.title, lang)}
                >
                  <span className="segmented__label">
                    {resumedNow.includes(c) ? '↺ ' : ''}
                    {pickText(c.title, lang)}
                  </span>
                  <span className="segmented__count">
                    {level ? `${level.icon} ` : ''}
                    {done}/{c.levels.divino}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {shown === 'active' && open && (
          <CurrentChallenge
            key={open.id}
            challenge={open}
            lists={lists}
            progress={progress}
            resume={resumedNow.includes(open) ? openResume(open, progress, now) : undefined}
          />
        )}

        {shown === 'upcoming' &&
          upcoming.map((c) => (
            <div key={c.id} className="card" style={{ marginBottom: 8 }}>
              <b>{pickText(c.title, lang)}</b>
              <p className="hint" style={{ margin: '4px 0 0' }}>
                {pickText(c.condition, lang)} · {t.challenges.startsOn(formatDay(c.start, t.locale))}
              </p>
              {c.suggestions && (
                <div style={{ marginTop: 12 }}>
                  <Suggestions suggestions={c.suggestions} />
                </div>
              )}
            </div>
          ))}

        {shown === 'unfinished' && !loading && resumable.length > 0 && !unlocked && (
          <p className="hint" style={{ margin: '0 0 8px' }}>
            {t.challenges.pastHint}
          </p>
        )}

        {(shown === 'unfinished' || shown === 'finished') &&
          !loading &&
          (shown === 'unfinished' ? resumable : finished).length === 0 && (
            <div className="empty">
              <div className="empty__icon">{shown === 'unfinished' ? '⏳' : '⚡'}</div>
              <p className="empty__title">
                {shown === 'unfinished' ? t.challenges.noneUnfinished : t.challenges.noneFinished}
              </p>
              <p className="hint">
                {shown === 'unfinished' ? t.challenges.noneUnfinishedHint : t.challenges.noneFinishedHint}
              </p>
            </div>
          )}

        {(shown === 'unfinished' || shown === 'finished') &&
          (shown === 'unfinished' ? resumable : finished).map((c) => {
            const done = countDone(c, progress)
            const level = levelReached(c, done)
            const resumes = progress.challenges?.[c.id]?.resumed?.length ?? 0
            return (
              <div key={c.id} className="card" style={{ marginBottom: 8 }}>
                <b>
                  {c.start.slice(0, 7)} · {pickText(c.title, lang)}
                </b>
                <p className="hint" style={{ margin: '4px 0 0' }}>
                  {pickText(c.condition, lang)}
                </p>
                <p className="hint" style={{ margin: '4px 0 0' }}>
                  {done}/{c.levels.divino} ·{' '}
                  {level ? `${level.icon} ${t.level[level.key]}` : t.challenges.noLevel}
                  {resumes > 0 ? t.challenges.resumedTimes(resumes) : ''}
                </p>
                {shown === 'unfinished' && unlocked && (
                  <button
                    type="button"
                    className="btn btn--sm"
                    style={{ marginTop: 10 }}
                    onClick={() => setConfirming(c)}
                  >
                    {t.challenges.resume}
                  </button>
                )}
              </div>
            )
          })}
      </div>

      {confirming && (
        <Modal
          title={t.challenges.resumeTitle(pickText(confirming.title, lang))}
          confirmLabel={t.challenges.resumeConfirm}
          onCancel={() => setConfirming(undefined)}
          onConfirm={confirmResume}
        >
          <p style={{ marginTop: 0 }}>
            {t.challenges.resumeBody(
              countDone(confirming, progress),
              confirming.levels.divino,
              monthLabel(confirming, t.locale),
              Boolean(progress.challenges?.[confirming.id]?.resumed?.length),
              formatDate(endOfMonth(now) - 1, t.locale),
            )}
          </p>
          <p className="hint" style={{ marginBottom: 0 }}>
            {t.challenges.resumeWarning}
          </p>
        </Modal>
      )}
    </>
  )
}

function CurrentChallenge({
  challenge,
  lists,
  progress,
  resume,
}: {
  challenge: Challenge
  lists: TrophyList[]
  progress: ProgressState
  /** A retomada em curso, quando o desafio é de um mês que já passou. */
  resume?: ResumeWindow
}) {
  const t = useMessages()
  const lang = useLang()
  const done = countDone(challenge, progress)
  const windows = windowsOf(challenge, progress)
  const until = resume?.to ?? monthWindow(challenge).to
  const daysLeft = Math.ceil((until - Date.now()) / 86_400_000)
  const [showIgnored, setShowIgnored] = useState(false)
  const prefs = usePrefs()
  const revealHere = progress.challenges?.[challenge.id]?.revealSecrets
  const reveals = (game: GameProgress) => revealHere ?? game.revealSecrets ?? prefs.revealSecrets
  const ignored = new Set(progress.challenges?.[challenge.id]?.ignored)
  const [expanded, setExpanded] = useState(() => loadOpen(challenge.id))

  useEffect(() => saveOpen(challenge.id, expanded), [challenge.id, expanded])

  const toggleGroup = (slug: string) =>
    setExpanded((open) => (open.includes(slug) ? open.filter((s) => s !== slug) : [...open, slug]))

  // Agrupa o pool por jogo, na ordem do catálogo, para dar cara de "volte a este jogo".
  // Fica o que conta (obtido em algum período do desafio, de qualquer lista) e o
  // que dá para buscar (pendente de jogo ativo). Obtido fora dos períodos não volta
  // a valer, e pendente de jogo no backlog não é indicado. Pendente que o jogador
  // ignorou sai das indicações e só volta à vista com "Mostrar ignorados".
  // Contando por jogo, o jogo que já valeu não pede mais nada: só mostra o obtido.
  const counted = new Set(
    challenge.countBy === 'game' ? earnedInWindows(challenge, progress).map((p) => p.slug) : [],
  )
  const all = lists.map((list) => {
    const slug = list.game.slug
    const game = progress.games[slug] ?? EMPTY_GAME
    const ids = new Set(challenge.pool.filter((p) => p.slug === slug).map((p) => p.trophyId))
    const benched = ids.size > 0 && (onBacklog(list, game) || counted.has(slug))
    const rows: { trophy: Trophy; skipped: boolean }[] = []
    for (const trophy of [...list.trophies, ...(list.dlc ?? []).flatMap((p) => p.trophies)]) {
      if (!ids.has(trophy.id)) continue
      const at = game.earned[trophy.id]
      if (at !== undefined) {
        if (inWindows(at, windows)) rows.push({ trophy, skipped: false })
      } else if (!benched) {
        rows.push({ trophy, skipped: ignored.has(trophyKey(slug, trophy.id)) })
      }
    }
    return { list, game, rows }
  })

  // Referência, à parte das indicações: jogos do backlog com troféus do pool ainda
  // por fazer. Não entram na contagem nem nos grupos acima; servem para escolher
  // o próximo jogo a puxar para a lista principal. Jogo que já valeu no mês
  // (contando por jogo) não ajuda mais e fica de fora.
  const reserve = lists
    .map((list) => {
      const slug = list.game.slug
      const game = progress.games[slug] ?? EMPTY_GAME
      if (!onBacklog(list, game) || counted.has(slug)) return undefined
      const ids = new Set(challenge.pool.filter((p) => p.slug === slug).map((p) => p.trophyId))
      const trophies = [...list.trophies, ...(list.dlc ?? []).flatMap((p) => p.trophies)].filter(
        (t) => ids.has(t.id) && game.earned[t.id] === undefined,
      )
      return trophies.length > 0 ? { list, game, trophies } : undefined
    })
    .filter((g) => g !== undefined)
    .sort((a, b) => b.trophies.length - a.trophies.length)

  const kept = all.filter((g) => g.rows.some((r) => !r.skipped))
  const shown = kept.reduce((sum, g) => sum + g.rows.filter((r) => !r.skipped).length, 0)
  const skipped = all.reduce((sum, g) => sum + g.rows.filter((r) => r.skipped).length, 0)
  const listing = showIgnored && skipped > 0
  const withSecrets = [
    ...all.filter((g) =>
      g.rows.some((r) => r.trophy.secret && g.game.earned[r.trophy.id] === undefined),
    ),
    ...reserve.filter((g) => g.trophies.some((t) => t.secret)),
  ].map((g) => g.game)
  const reveal = revealToggle(withSecrets, revealHere, prefs.revealSecrets)
  const groups = all
    .map((g) => ({ ...g, rows: listing ? g.rows : g.rows.filter((r) => !r.skipped) }))
    .filter((g) => g.rows.length > 0)

  return (
    <section className="stack" style={{ marginBottom: 24 }}>
      <div className="card stack">
        <div>
          <h2 style={{ margin: 0 }}>{pickText(challenge.title, lang)}</h2>
          <p style={{ margin: '4px 0 0' }}>{pickText(challenge.condition, lang)}</p>
          {challenge.rationale && (
            <p className="hint" style={{ margin: '4px 0 0' }}>
              {pickText(challenge.rationale, lang)}
            </p>
          )}
          <p className="hint" style={{ margin: '4px 0 0' }}>
            {challenge.pool.length
              ? t.challenges.active(shown, kept.length)
              : t.challenges.noCatalogGame}{' '}
            · {t.challenges.daysLeft(daysLeft)}
          </p>
          {resume && (
            <p className="hint" style={{ margin: '4px 0 0' }}>
              {t.challenges.resumedOn(
                formatDate(resume.from, t.locale),
                monthLabel(challenge, t.locale),
                windows.length > 2,
              )}
            </p>
          )}
        </div>
        <LevelTrack challenge={challenge} done={done} resumed={Boolean(resume)} />
        {resume && (
          <div>
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={() => stopResume(challenge.id)}
            >
              {t.challenges.stop}
            </button>
          </div>
        )}
      </div>

      {(skipped > 0 || withSecrets.length > 0) && (
        <div className="chip-grid">
          {skipped > 0 && (
            <button
              type="button"
              className={listing ? 'chip-option is-active' : 'chip-option'}
              onClick={() => setShowIgnored(!listing)}
              aria-pressed={listing}
            >
              {t.challenges.showIgnored(skipped)}
            </button>
          )}
          {withSecrets.length > 0 && (
            <button
              type="button"
              className={reveal.on ? 'chip-option is-active' : 'chip-option'}
              onClick={() => setChallengeReveal(challenge.id, reveal.next)}
              aria-pressed={reveal.on}
            >
              {t.common.revealSecrets}
            </button>
          )}
        </div>
      )}

      {groups.length === 0 &&
        challenge.pool.length > 0 &&
        (skipped > 0 ? (
          <div className="empty">
            <div className="empty__icon">🙈</div>
            <p className="empty__title">{t.challenges.allIgnored}</p>
            <p className="hint">
              {t.challenges.allIgnoredHint}
            </p>
          </div>
        ) : (
          <div className="empty">
            <div className="empty__icon">📚</div>
            <p className="empty__title">{t.challenges.noneInActive}</p>
            <p className="hint">
              {t.challenges.noneInActiveHint}
            </p>
          </div>
        ))}

      {groups.length > 0 && (
        <div className="game-groups">
          {groups.map(({ list, game, rows }) => {
            const slug = list.game.slug
            const isOpen = expanded.includes(slug)
            const got = rows.filter((r) => game.earned[r.trophy.id] !== undefined).length
            const pending = rows.filter((r) => !r.skipped && game.earned[r.trophy.id] === undefined).length
            const left = rows.filter((r) => r.skipped).length
            const rest = [
              pending > 0 && t.challenges.pendingCount(pending),
              left > 0 && t.challenges.ignoredCount(left),
            ].filter(Boolean)
            return (
              <div key={slug} className={isOpen ? 'game-group is-open' : 'game-group'}>
                <div className="game-group__head">
                  <button
                    type="button"
                    className="game-group__toggle"
                    onClick={() => toggleGroup(slug)}
                    aria-expanded={isOpen}
                  >
                    <ChevronDownIcon className="game-group__chevron" width={18} height={18} />
                    <span className="game-group__title">{list.game.title}</span>
                    <span className="game-group__count">
                      {got > 0 && <b>✓ {got}</b>}
                      {got > 0 && rest.length > 0 && ' · '}
                      {rest.join(' · ')}
                    </span>
                  </button>
                  <Link
                    to={gamePath(slug)}
                    className="game-group__link"
                    aria-label={t.challenges.open(list.game.title)}
                    title={t.challenges.openTitle}
                  >
                    <ArrowUpRightIcon width={18} height={18} />
                  </Link>
                </div>

                {isOpen && (
                  <div className="trophy-list">
                    {rows.map(({ trophy, skipped: off }) => {
                      const reveal = reveals(game)
                      const name = trophy.secret && !reveal ? t.trophy.hiddenLower : trophy.name
                      return (
                        <TrophyRow
                          key={trophy.id}
                          trophy={trophy}
                          earnedAt={game.earned[trophy.id]}
                          reveal={reveal}
                          muted={off}
                          subtitle={off ? t.challenges.ignoredHere : undefined}
                          aside={
                            // Só o que falta se ignora: obtido na janela já conta e fica.
                            game.earned[trophy.id] === undefined && (
                              <button
                                type="button"
                                className="trophy__aside"
                                onClick={() => {
                                  toggleIgnored(challenge.id, trophyKey(slug, trophy.id))
                                  // Devolveu o último: o botão some, e o próximo ignorado
                                  // não pode reaparecer já à vista.
                                  if (off && skipped === 1) setShowIgnored(false)
                                }}
                                aria-label={off ? t.challenges.unignoreName(name) : t.challenges.ignoreName(name)}
                                title={off ? t.challenges.unignore : t.challenges.ignore}
                              >
                                {off ? <EyeIcon /> : <EyeOffIcon />}
                              </button>
                            )
                          }
                          onToggle={() => toggleTrophy(slug, trophy.id)}
                        />
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {reserve.length > 0 && (
        <Reserve challengeId={challenge.id} games={reserve} reveals={reveals} />
      )}

      {challenge.pool.length === 0 && !challenge.suggestions && (
        <div className="empty">
          <div className="empty__icon">📭</div>
          <p className="empty__title">{t.challenges.noGameFits}</p>
        </div>
      )}

      {challenge.suggestions && <Suggestions suggestions={challenge.suggestions} />}
    </section>
  )
}

/**
 * Jogos do backlog que servem para o desafio, recolhidos atrás de um botão.
 * É só consulta: o que está aqui não conta como indicação, e para valer o jogo
 * tem de ir para a lista principal.
 */
function Reserve({
  challengeId,
  games,
  reveals,
}: {
  challengeId: string
  games: { list: TrophyList; game: GameProgress; trophies: Trophy[] }[]
  reveals: (game: GameProgress) => boolean
}) {
  const t = useMessages()
  const [show, setShow] = useState(false)
  const [expanded, setExpanded] = useState<string[]>([])
  const total = games.reduce((sum, g) => sum + g.trophies.length, 0)

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="chip-grid">
        <button
          type="button"
          className={show ? 'chip-option is-active' : 'chip-option'}
          onClick={() => setShow(!show)}
          aria-pressed={show}
          aria-controls={`reserve-${challengeId}`}
        >
          {t.challenges.reserve(games.length, total)}
        </button>
      </div>

      {show && (
        <div id={`reserve-${challengeId}`} className="stack" style={{ gap: 8 }}>
          <p className="hint" style={{ margin: 0 }}>
            {t.challenges.reserveHint}
          </p>
          <div className="game-groups">
            {games.map(({ list, game, trophies }) => {
              const slug = list.game.slug
              const isOpen = expanded.includes(slug)
              return (
                <div key={slug} className={isOpen ? 'game-group is-open' : 'game-group'}>
                  <div className="game-group__head">
                    <button
                      type="button"
                      className="game-group__toggle"
                      onClick={() =>
                        setExpanded((open) =>
                          open.includes(slug) ? open.filter((s) => s !== slug) : [...open, slug],
                        )
                      }
                      aria-expanded={isOpen}
                    >
                      <ChevronDownIcon className="game-group__chevron" width={18} height={18} />
                      <span className="game-group__title">{list.game.title}</span>
                      <span className="game-group__count">
                        {t.challenges.trophies(trophies.length)}
                      </span>
                    </button>
                    <Link
                      to={gamePath(slug)}
                      className="game-group__link"
                      aria-label={t.challenges.open(list.game.title)}
                      title={t.challenges.openTitle}
                    >
                      <ArrowUpRightIcon width={18} height={18} />
                    </Link>
                  </div>

                  {isOpen && (
                    <div className="trophy-list">
                      {trophies.map((trophy) => (
                        <TrophyRow
                          key={trophy.id}
                          trophy={trophy}
                          reveal={reveals(game)}
                          muted
                          onToggle={() => toggleTrophy(slug, trophy.id)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
