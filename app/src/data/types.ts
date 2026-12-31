/**
 * Espelho de `schema/trophy_list.schema.json`. O schema continua sendo a fonte
 * da verdade — se ele mudar, estes tipos mudam junto.
 */

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum'

export type TrophyType =
  | 'story'
  | 'exploration'
  | 'challenge'
  | 'collection'
  | 'sidequest'
  | 'boss'
  | 'mechanic'
  | 'minigame'
  | 'postgame'
  | 'multiplayer'

export type Origin =
  | 'original'
  | 'native-steam'
  | 'native-playstation'
  | 'native-xbox'
  | 'native-other'

export interface Trophy {
  id: string
  name: string
  description: string
  tier: Tier
  type: TrophyType
  /** Regra 1: onde o jogador confirma, dentro do jogo, que cumpriu. */
  verification: string
  missable: boolean
  secret: boolean
  origin: Origin
  originId?: string
  notes?: string
}

/** Regra 14: pacote de DLC nunca entra na conta da Platina base. */
export interface DlcPack {
  name: string
  trophies: Trophy[]
}

export interface GameMeta {
  title: string
  slug: string
  code: string
  targetPlatform: string
  mode: 'genesis' | 'port'
  developer?: string
  publisher?: string
  /** Do vocabulário em `schema/genres.json` (a lista da TrueAchievements), já com o nome nas duas línguas. */
  genres?: GenreTag[]
  themes?: GenreTag[]
  releaseYear?: number
  estimatedDifficulty?: number
  estimatedHours?: string
  listVersion: string
  rulesetVersion: string
}

export interface TrophyList {
  game: GameMeta
  trophies: Trophy[]
  dlc?: DlcPack[]
}

/** Uma linha do `catalog.json`, gerado por `scripts/build-catalog.mjs`. */
export interface CatalogEntry {
  /** Só os não-platinum: a Platina é derivada e viaja em `platinumId`. */
  trophyIds: string[]
  platinumId: string | null
  slug: string
  title: string
  code: string
  targetPlatform: string
  mode: 'genesis' | 'port'
  developer?: string
  /** Do vocabulário em `schema/genres.json` (a lista da TrueAchievements), já com o nome nas duas línguas. */
  genres?: GenreTag[]
  themes?: GenreTag[]
  releaseYear?: number
  estimatedDifficulty?: number
  estimatedHours?: string
  listVersion: string
  total: number
  counts: Record<Tier, number>
  dlcPacks: number
  dlcTotal: number
}

/** Um gênero ou tema: `id` estável, nome para mostrar. */
export interface GenreTag {
  id: string
  name: { en: string; pt: string }
}

/** Texto nas duas línguas. String solta é formato antigo e vale para ambas. */
export type Localized = string | { en: string; pt: string }

/**
 * `challenges/<AAAA-MM>-<N>.json`, escrito pelo agente pantheon-challenger. Um
 * mês comporta de 1 a 3 desafios; o limite é conferido em `build-catalog.mjs`.
 */
export interface Challenge {
  /** `AAAA-MM-N`: o mês e a vaga dele (1, 2 ou 3). */
  id: string
  title: Localized
  /** A regra em texto: o app não a interpreta, só exibe. */
  condition: Localized
  rationale?: Localized
  /** AAAA-MM-DD, inclusivos. Só conta troféu obtido dentro da janela. */
  start: string
  end: string
  levels: Record<ChallengeLevel, number>
  /**
   * O que os níveis contam. `trophy` (padrão): cada troféu do pool obtido.
   * `game`: cada jogo distinto com ao menos um troféu do pool obtido.
   * `complete`: cada jogo com todos os troféus do pool obtidos, o último deles
   * dentro da janela; os outros podem ser de antes.
   */
  countBy?: 'trophy' | 'game' | 'complete'
  /** Pode ser vazio quando nenhum jogo do catálogo cabe no tema; aí há `suggestions`. */
  pool: { slug: string; trophyId: string }[]
  /** Jogos fora do catálogo indicados para comprar, com preço conferido em `checkedAt`. */
  suggestions?: ChallengeSuggestions
}

export interface ChallengeSuggestions {
  /** AAAA-MM-DD: quando os preços foram conferidos. */
  checkedAt: string
  games: {
    title: string
    genre?: Localized
    why?: Localized
    /** Metascore (crítica) da versão de Switch, ou da plataforma principal; ausente se não houver. */
    metacritic?: { score: number; url: string }
    prices: {
      store: string
      /** Preço atual em reais. */
      brl: number
      /** Preço cheio, só quando `brl` é promoção. */
      regularBrl?: number
      url: string
    }[]
  }[]
}

export type ChallengeLevel = 'mortal' | 'heroi' | 'divino'

export interface Catalog {
  generatedAt: string
  games: CatalogEntry[]
}
