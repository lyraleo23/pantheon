import { useSyncExternalStore } from 'react'
import { getPrefs } from './prefs'

/**
 * O progresso do jogador. Fica no `localStorage` do aparelho — o celular e o
 * navegador do PC são contagens independentes, e a ponte entre eles é o backup
 * em Ajustes.
 *
 * A chave é sempre `game.slug` + `trophy.id`, nunca a posição na lista: assim
 * uma revisão da lista degrada bem. ID que sumiu vira órfão ignorado, ID novo
 * nasce pendente.
 */

const KEY = 'pantheon-progress-v1'

/** Lista principal (o que você está jogando) ou backlog (o resto). */
export type Shelf = 'main' | 'backlog'

export interface GameProgress {
  /** ID do troféu → quando foi obtido. IDs de DLC convivem aqui. */
  earned: Record<string, number>
  startedAt?: number
  /** Revelar (ou esconder) os secretos deste jogo. Sem ela, vale o padrão de Ajustes. */
  revealSecrets?: boolean
  /** Escolha manual de lista. Sem ela, vale o padrão de `shelfOf`. */
  shelf?: Shelf
}

/** O que o jogador decidiu sobre um desafio. Não mexe no progresso dos jogos. */
export interface ChallengeProgress {
  /**
   * `slug/trophyId` que o jogador tirou das indicações deste desafio, por achar
   * difícil ou longe demais. Vale só aqui: o troféu segue normal no jogo e em
   * outros desafios, e conta se for obtido mesmo assim.
   */
  ignored: string[]
  /** Vence a escolha de cada jogo, só neste desafio. Sem ela, vale a do jogo. */
  revealSecrets?: boolean
  /**
   * Períodos em que o desafio, já encerrado, voltou a valer. O que for obtido
   * dentro deles soma ao que valeu no mês original. É o histórico da retomada.
   */
  resumed?: ResumeWindow[]
}

/** Instantes em ms: `from` inclusivo, `to` exclusivo. */
export interface ResumeWindow {
  from: number
  to: number
}

export interface ProgressState {
  version: 1
  games: Record<string, GameProgress>
  /** Por id de desafio. Opcional: progresso salvo antes disso não tem. */
  challenges?: Record<string, ChallengeProgress>
}

/** Chave de um troféu dentro de `ChallengeProgress.ignored`. */
export function trophyKey(slug: string, trophyId: string): string {
  return `${slug}/${trophyId}`
}

/** Referência estável: jogo nunca aberto não pode gerar objeto novo a cada render. */
const EMPTY_EARNED: Record<string, number> = {}
export const EMPTY_GAME: GameProgress = Object.freeze({ earned: EMPTY_EARNED })

const EMPTY_STATE: ProgressState = { version: 1, games: {} }

/**
 * "Esconder" só é escolha quando o padrão é revelar. Com o padrão oculto é sobra
 * de versão antiga, e prenderia o jogo escondido quando o padrão mudasse.
 */
function dropStaleHides(games: Record<string, GameProgress>): Record<string, GameProgress> {
  if (getPrefs().revealSecrets) return games
  return Object.fromEntries(
    Object.entries(games).map(([slug, game]) => [
      slug,
      game?.revealSecrets === false ? { ...game, revealSecrets: undefined } : game,
    ]),
  )
}

function read(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return EMPTY_STATE

    const parsed = JSON.parse(raw) as Partial<ProgressState>
    if (!parsed || typeof parsed !== 'object' || !parsed.games) return EMPTY_STATE
    return { version: 1, games: dropStaleHides(parsed.games), challenges: parsed.challenges }
  } catch {
    // Storage corrompido ou bloqueado não pode impedir o app de abrir.
    return EMPTY_STATE
  }
}

let state = read()
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

function commit(next: ProgressState) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Modo privado do Safari e afins: o app segue funcionando na sessão.
  }
  emit()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function snapshot(): ProgressState {
  return state
}

// Outra aba do mesmo navegador escreveu: adota o que está no disco.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return
    state = read()
    emit()
  })
}

export function useProgress(): ProgressState {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

export function useGameProgress(slug: string): GameProgress {
  return useProgress().games[slug] ?? EMPTY_GAME
}

function update(slug: string, change: (game: GameProgress) => GameProgress) {
  const current = state.games[slug] ?? EMPTY_GAME
  commit({ ...state, games: { ...state.games, [slug]: change(current) } })
}

/**
 * Pede ao navegador para não descartar o progresso quando faltar espaço. Uma vez
 * por visita, e só depois de um gesto: há navegador que mostra uma pergunta.
 */
let askedToPersist = false
function keepStorage() {
  if (askedToPersist) return
  askedToPersist = true
  navigator.storage?.persist?.().catch(() => {})
}

export function toggleTrophy(slug: string, id: string) {
  keepStorage()
  update(slug, (game) => {
    const earned = { ...game.earned }
    if (id in earned) {
      delete earned[id]
    } else {
      earned[id] = Date.now()
    }
    return { ...game, earned, startedAt: game.startedAt ?? Date.now() }
  })
}

/** Escolha igual ao padrão não é gravada: assim ela acompanha o padrão se ele mudar. */
export function setRevealSecrets(slug: string, reveal: boolean) {
  const revealSecrets = reveal === getPrefs().revealSecrets ? undefined : reveal
  update(slug, (game) => ({ ...game, revealSecrets }))
}

/**
 * "Revelar secretos" de uma tela com vários jogos. `games` são os que têm secreto
 * pendente à vista; `override` é a escolha feita na tela, que vence a de cada jogo.
 * `next` é o que gravar ao tocar no chip: `undefined` quando basta voltar ao que
 * os jogos e o padrão já dizem.
 */
export function revealToggle(
  games: GameProgress[],
  override: boolean | undefined,
  byDefault: boolean,
): { on: boolean; next: boolean | undefined } {
  const natural = games.every((game) => game.revealSecrets ?? byDefault)
  const on = override ?? natural
  return { on, next: natural === !on ? undefined : !on }
}

export function setChallengeReveal(challengeId: string, revealSecrets: boolean | undefined) {
  updateChallenge(challengeId, { revealSecrets })
}

/**
 * A escolha manual sempre vence. Sem ela, jogo não iniciado mora no backlog e
 * vai sozinho para a lista principal no primeiro troféu marcado. Mesmo critério
 * de "iniciado" do filtro do sorteio: `startedAt`, que desmarcar não apaga.
 */
export function shelfOf(game: GameProgress): Shelf {
  return game.shelf ?? (game.startedAt ? 'main' : 'backlog')
}

/** Só muda de lista: o progresso do jogo fica intacto. */
export function setShelf(slug: string, shelf: Shelf) {
  update(slug, (game) => ({ ...game, shelf }))
}

function updateChallenge(id: string, change: Partial<ChallengeProgress>) {
  const current = state.challenges?.[id] ?? { ignored: [] }
  commit({ ...state, challenges: { ...state.challenges, [id]: { ...current, ...change } } })
}

/** Volta a contar um desafio encerrado, de agora até `until`. */
export function resumeChallenge(challengeId: string, until: number) {
  const resumed = state.challenges?.[challengeId]?.resumed ?? []
  updateChallenge(challengeId, { resumed: [...resumed, { from: Date.now(), to: until }] })
}

/** Encerra a retomada agora. O que foi obtido até aqui continua valendo. */
export function stopResume(challengeId: string) {
  const now = Date.now()
  const resumed = (state.challenges?.[challengeId]?.resumed ?? []).map((w) =>
    w.from <= now && now < w.to ? { ...w, to: now } : w,
  )
  updateChallenge(challengeId, { resumed })
}

/** Tira o troféu das indicações do desafio, ou devolve se já estava fora. */
export function toggleIgnored(challengeId: string, key: string) {
  const ignored = state.challenges?.[challengeId]?.ignored ?? []
  const next = ignored.includes(key) ? ignored.filter((k) => k !== key) : [...ignored, key]
  updateChallenge(challengeId, { ignored: next })
}

export function clearGame(slug: string) {
  const games = { ...state.games }
  delete games[slug]
  commit({ ...state, games })
}

export function clearAll() {
  commit({ version: 1, games: {} })
}

export function getState(): ProgressState {
  return state
}

export function replaceState(next: ProgressState) {
  commit(next)
}
