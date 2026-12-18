import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadCatalog, loadChallenges, loadGame } from '../data/catalog'
import type {
  Challenge,
  ChallengeLevel,
  ChallengeSuggestions,
  Trophy,
  TrophyList,
} from '../data/types'
import { useAsync } from '../hooks/useAsync'
import {
  EMPTY_GAME,
  revealToggle,
  setChallengeReveal,
  shelfOf,
  toggleIgnored,
  toggleTrophy,
  trophyKey,
  useProgress,
  type GameProgress,
  type ProgressState,
} from '../store/progress'
import { usePrefs } from '../store/prefs'
import { platinumUnlocked } from '../lib/stats'
import { TrophyRow } from '../components/TrophyRow'
import { ArrowUpRightIcon, ChevronDownIcon, EyeIcon, EyeOffIcon } from '../components/icons'

const LEVELS: { key: ChallengeLevel; label: string; icon: string }[] = [
  { key: 'mortal', label: 'Mortal', icon: '🗿' },
  { key: 'heroi', label: 'Herói', icon: '🛡️' },
  { key: 'divino', label: 'Divino', icon: '⚡' },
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

/** Datas AAAA-MM-DD no fuso do aparelho: o mês do desafio é o mês do jogador. */
function windowOf(c: Challenge): [number, number] {
  const from = new Date(`${c.start}T00:00:00`).getTime()
  const to = new Date(`${c.end}T00:00:00`).getTime() + 86_400_000
  return [from, to]
}

/** Troféus do pool obtidos dentro da janela. Antes dela não vale. */
function earnedInWindow(c: Challenge, progress: ProgressState) {
  const [from, to] = windowOf(c)
  return c.pool.filter(({ slug, trophyId }) => {
    const at = progress.games[slug]?.earned[trophyId]
    return at !== undefined && at >= from && at < to
  })
}

/** O que os níveis medem: troféus obtidos ou, com `countBy: 'game'`, jogos distintos. */
function countDone(c: Challenge, progress: ProgressState): number {
  const earned = earnedInWindow(c, progress)
  return c.countBy === 'game' ? new Set(earned.map((p) => p.slug)).size : earned.length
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
  const base = list.trophies.filter((t) => t.tier !== 'platinum').map((t) => t.id)
  return !platinumUnlocked(base, game.earned)
}

function LevelTrack({ challenge, done }: { challenge: Challenge; done: number }) {
  const goal = challenge.levels.divino
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="bar__label">
        <span>{done} obtidos no período</span>
        <span>
          {done}/{goal}
        </span>
      </div>
      <div className={done >= goal ? 'bar bar--complete' : 'bar'}>
        <div className="bar__fill" style={{ width: `${Math.min(100, (done / goal) * 100)}%` }} />
      </div>
      <div className="chip-grid">
        {LEVELS.map(({ key, label, icon }) => (
          <span
            key={key}
            className={done >= challenge.levels[key] ? 'chip-option is-active' : 'chip-option'}
          >
            {icon} {label} · {challenge.levels[key]}
          </span>
        ))}
      </div>
    </div>
  )
}

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** AAAA-MM-DD → DD/MM/AAAA, sem passar por Date para não escorregar de fuso. */
function dayBR(day: string) {
  const [y, m, d] = day.split('-')
  return `${d}/${m}/${y}`
}

/**
 * Jogos fora do catálogo indicados para o tema, do mais barato ao mais caro.
 * Preço muda: a data da conferência fica à vista.
 */
function Suggestions({ suggestions }: { suggestions: ChallengeSuggestions }) {
  const cheapest = (g: ChallengeSuggestions['games'][number]) =>
    Math.min(...g.prices.map((p) => p.brl), Infinity)
  const games = [...suggestions.games].sort((a, b) => cheapest(a) - cheapest(b))
  return (
    <div className="stack" style={{ gap: 8 }}>
      <h3 className="section-title" style={{ margin: 0 }}>
        Jogos sugeridos
      </h3>
      <p className="hint" style={{ margin: 0 }}>
        Preços conferidos em {dayBR(suggestions.checkedAt)}; podem ter mudado.
      </p>
      {games.map((g) => (
        <div key={g.title} className="card" style={{ padding: 12 }}>
          <b>{g.title}</b>
          {g.genre && <span className="hint"> · {g.genre}</span>}
          {g.metacritic && (
            <>
              <span className="hint"> · </span>
              <a
                className="hint"
                href={g.metacritic.url}
                target="_blank"
                rel="noopener noreferrer"
                title="Nota da crítica no Metacritic"
              >
                Metacritic {g.metacritic.score}
              </a>
            </>
          )}
          {g.why && (
            <p className="hint" style={{ margin: '4px 0 0' }}>
              {g.why}
            </p>
          )}
          <div className="chip-grid" style={{ marginTop: 8 }}>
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
          </div>
        </div>
      ))}
    </div>
  )
}

export function ChallengesPage() {
  const progress = useProgress()
  const { data, error, loading } = useAsync(
    () =>
      Promise.all([
        loadChallenges(),
        loadCatalog().then((c) => Promise.all(c.games.map((g) => loadGame(g.slug)))),
      ]),
    [],
  )

  const [pick, setPick] = useState(loadPick)

  useEffect(() => {
    if (pick === undefined) return
    try {
      localStorage.setItem(PICK_KEY, pick)
    } catch {
      // Modo privado do Safari e afins: a escolha vale só nesta sessão.
    }
  }, [pick])

  const [challenges = [], lists = []] = data ?? []
  const now = Date.now()
  const current = challenges.filter((c) => {
    const [from, to] = windowOf(c)
    return now >= from && now < to
  })
  const upcoming = challenges.filter((c) => windowOf(c)[0] > now)
  const past = challenges.filter((c) => windowOf(c)[1] <= now)

  // Escolha de um mês que já passou não vale para o seguinte: volta ao primeiro.
  const open = current.find((c) => c.id === pick) ?? current[0]

  return (
    <>
      <header className="header">
        <div className="header__titles">
          <h1>Desafios</h1>
          <p className="header__sub">
            {loading
              ? 'Carregando…'
              : current.length > 1
                ? `${current.length} desafios do mês em andamento`
                : current.length
                  ? 'Desafio do mês em andamento'
                  : 'Nenhum desafio ativo'}
          </p>
        </div>
      </header>

      <div className="page">
        {error && (
          <div className="empty">
            <div className="empty__icon">⚠️</div>
            <p className="empty__title">Não deu para carregar os desafios</p>
            <p className="hint">{error.message}</p>
          </div>
        )}

        {!loading && !error && challenges.length === 0 && (
          <div className="empty">
            <div className="empty__icon">🎯</div>
            <p className="empty__title">Nenhum desafio ainda</p>
            <p className="hint">Crie um com /challenge no Claude Code.</p>
          </div>
        )}

        {current.length > 1 && (
          <div className="segmented" style={{ marginBottom: 12 }}>
            {current.map((c) => {
              const done = countDone(c, progress)
              const level = levelReached(c, done)
              return (
                <button
                  key={c.id}
                  type="button"
                  className={c === open ? 'segmented__option is-active' : 'segmented__option'}
                  onClick={() => setPick(c.id)}
                  aria-pressed={c === open}
                  title={c.title}
                >
                  <span className="segmented__label">{c.title}</span>
                  <span className="segmented__count">
                    {level ? `${level.icon} ` : ''}
                    {done}/{c.levels.divino}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {open && (
          <CurrentChallenge key={open.id} challenge={open} lists={lists} progress={progress} />
        )}

        {upcoming.length > 0 && <h2 className="section-title">Em breve</h2>}
        {upcoming.map((c) => (
          <div key={c.id} className="card" style={{ marginBottom: 8 }}>
            <b>{c.title}</b>
            <p className="hint" style={{ margin: '4px 0 0' }}>
              {c.condition} · começa em {c.start}
            </p>
            {c.suggestions && (
              <div style={{ marginTop: 12 }}>
                <Suggestions suggestions={c.suggestions} />
              </div>
            )}
          </div>
        ))}

        {past.length > 0 && <h2 className="section-title">Anteriores</h2>}
        {past.map((c) => {
          const done = countDone(c, progress)
          const level = levelReached(c, done)
          return (
            <div key={c.id} className="card" style={{ marginBottom: 8 }}>
              <b>
                {c.start.slice(0, 7)} · {c.title}
              </b>
              <p className="hint" style={{ margin: '4px 0 0' }}>
                {done}/{c.levels.divino} · {level ? `${level.icon} ${level.label}` : 'Nenhum nível'}
              </p>
            </div>
          )
        })}
      </div>
    </>
  )
}

function CurrentChallenge({
  challenge,
  lists,
  progress,
}: {
  challenge: Challenge
  lists: TrophyList[]
  progress: ProgressState
}) {
  const done = countDone(challenge, progress)
  const [from, to] = windowOf(challenge)
  const daysLeft = Math.ceil((to - Date.now()) / 86_400_000)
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
  // Fica o que conta (obtido na janela, de qualquer lista) e o que dá para buscar
  // (pendente de jogo ativo). Obtido antes do início não volta a valer, e
  // pendente de jogo no backlog não é indicado. Pendente que o jogador ignorou
  // sai das indicações e só volta à vista com "Mostrar ignorados".
  // Contando por jogo, o jogo que já valeu no mês não pede mais nada: só mostra o obtido.
  const counted = new Set(
    challenge.countBy === 'game' ? earnedInWindow(challenge, progress).map((p) => p.slug) : [],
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
        if (at >= from && at < to) rows.push({ trophy, skipped: false })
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
          <h2 style={{ margin: 0 }}>{challenge.title}</h2>
          <p style={{ margin: '4px 0 0' }}>{challenge.condition}</p>
          {challenge.rationale && (
            <p className="hint" style={{ margin: '4px 0 0' }}>
              {challenge.rationale}
            </p>
          )}
          <p className="hint" style={{ margin: '4px 0 0' }}>
            {challenge.pool.length
              ? `${shown} troféus em ${kept.length} ${kept.length === 1 ? 'jogo ativo' : 'jogos ativos'}`
              : 'Nenhum jogo do catálogo ainda'}{' '}
            · {daysLeft} {daysLeft === 1 ? 'dia restante' : 'dias restantes'}
          </p>
        </div>
        <LevelTrack challenge={challenge} done={done} />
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
              🙈 Mostrar ignorados · {skipped}
            </button>
          )}
          {withSecrets.length > 0 && (
            <button
              type="button"
              className={reveal.on ? 'chip-option is-active' : 'chip-option'}
              onClick={() => setChallengeReveal(challenge.id, reveal.next)}
              aria-pressed={reveal.on}
            >
              🔒 Revelar secretos
            </button>
          )}
        </div>
      )}

      {groups.length === 0 &&
        challenge.pool.length > 0 &&
        (skipped > 0 ? (
          <div className="empty">
            <div className="empty__icon">🙈</div>
            <p className="empty__title">Tudo o que sobrou foi ignorado</p>
            <p className="hint">
              Toque em “Mostrar ignorados” para trazer algum de volta, ou adicione um jogo do backlog à
              lista principal.
            </p>
          </div>
        ) : (
          <div className="empty">
            <div className="empty__icon">📚</div>
            <p className="empty__title">Nenhum troféu deste desafio em jogos ativos</p>
            <p className="hint">
              O que falta está em jogos do backlog. Abra um e toque em “Adicionar à lista principal”.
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
              pending > 0 && `${pending} ${pending === 1 ? 'pendente' : 'pendentes'}`,
              left > 0 && `${left} ${left === 1 ? 'ignorado' : 'ignorados'}`,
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
                    to={`/jogo/${slug}`}
                    className="game-group__link"
                    aria-label={`Abrir ${list.game.title}`}
                    title="Abrir o jogo"
                  >
                    <ArrowUpRightIcon width={18} height={18} />
                  </Link>
                </div>

                {isOpen && (
                  <div className="trophy-list">
                    {rows.map(({ trophy: t, skipped: off }) => {
                      const reveal = reveals(game)
                      const name = t.secret && !reveal ? 'troféu oculto' : t.name
                      return (
                        <TrophyRow
                          key={t.id}
                          trophy={t}
                          earnedAt={game.earned[t.id]}
                          reveal={reveal}
                          muted={off}
                          subtitle={off ? 'Ignorado neste desafio' : undefined}
                          aside={
                            // Só o que falta se ignora: obtido na janela já conta e fica.
                            game.earned[t.id] === undefined && (
                              <button
                                type="button"
                                className="trophy__aside"
                                onClick={() => {
                                  toggleIgnored(challenge.id, trophyKey(slug, t.id))
                                  // Devolveu o último: o botão some, e o próximo ignorado
                                  // não pode reaparecer já à vista.
                                  if (off && skipped === 1) setShowIgnored(false)
                                }}
                                aria-label={off ? `Voltar a indicar ${name}` : `Ignorar ${name} neste desafio`}
                                title={off ? 'Voltar a indicar' : 'Ignorar neste desafio'}
                              >
                                {off ? <EyeIcon /> : <EyeOffIcon />}
                              </button>
                            )
                          }
                          onToggle={() => toggleTrophy(slug, t.id)}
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
          <p className="empty__title">Nenhum jogo do catálogo cabe neste desafio ainda</p>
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
          📚 No backlog · {games.length} {games.length === 1 ? 'jogo' : 'jogos'} · {total}{' '}
          {total === 1 ? 'troféu' : 'troféus'}
        </button>
      </div>

      {show && (
        <div id={`reserve-${challengeId}`} className="stack" style={{ gap: 8 }}>
          <p className="hint" style={{ margin: 0 }}>
            Só referência: estes jogos não estão ativos. Para valer, abra um e toque em “Adicionar à
            lista principal”.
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
                        {trophies.length} {trophies.length === 1 ? 'troféu' : 'troféus'}
                      </span>
                    </button>
                    <Link
                      to={`/jogo/${slug}`}
                      className="game-group__link"
                      aria-label={`Abrir ${list.game.title}`}
                      title="Abrir o jogo"
                    >
                      <ArrowUpRightIcon width={18} height={18} />
                    </Link>
                  </div>

                  {isOpen && (
                    <div className="trophy-list">
                      {trophies.map((t) => (
                        <TrophyRow
                          key={t.id}
                          trophy={t}
                          reveal={reveals(game)}
                          muted
                          onToggle={() => toggleTrophy(slug, t.id)}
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
