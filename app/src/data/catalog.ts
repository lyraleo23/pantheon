import type { Catalog, Challenge, TrophyList } from './types'

// BASE_URL é '/' em dev e '/pantheon/' no GitHub Pages. Caminho absoluto sem
// ele quebraria em produção; relativo quebraria nas rotas internas.
const DATA = `${import.meta.env.BASE_URL}data/`

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`${response.status} ao carregar ${path}`)
  return (await response.json()) as T
}

/**
 * Um arquivo de dados. São estáticos e cabem na memória: uma vez baixados, ficam.
 * Guardar a promessa evita duas requisições simultâneas do mesmo arquivo; guardar
 * o valor deixa a página nascer pronta, sem piscar "carregando" ao voltar para ela.
 */
class Resource<T> {
  value: T | undefined
  private promise: Promise<T> | undefined

  constructor(private path: string) {}

  load(): Promise<T> {
    this.promise ??= fetchJson<T>(`${DATA}${this.path}`).then(
      (value) => (this.value = value),
      (error) => {
        // Sem isso um erro de rede ficaria memorizado para sempre.
        this.promise = undefined
        throw error
      },
    )
    return this.promise
  }

  /** Usado pela pré-geração do HTML, que lê os arquivos do disco. */
  prime(value: T) {
    this.value = value
    this.promise = Promise.resolve(value)
  }
}

const catalog = new Resource<Catalog>('catalog.json')
const challenges = new Resource<Challenge[]>('challenges.json')
const lists = new Map<string, Resource<TrophyList>>()

function listOf(slug: string): Resource<TrophyList> {
  let list = lists.get(slug)
  if (!list) {
    list = new Resource<TrophyList>(`games/${slug}.json`)
    lists.set(slug, list)
  }
  return list
}

export const loadCatalog = () => catalog.load()
export const peekCatalog = () => catalog.value
export const primeCatalog = (value: Catalog) => catalog.prime(value)

export const loadChallenges = () => challenges.load()
export const peekChallenges = () => challenges.value

export const loadGame = (slug: string) => listOf(slug).load()
export const peekGame = (slug: string) => lists.get(slug)?.value
export const primeGame = (slug: string, value: TrophyList) => listOf(slug).prime(value)

/** Todas as listas, na ordem do catálogo. */
export function loadAllGames(): Promise<TrophyList[]> {
  return loadCatalog().then((c) => Promise.all(c.games.map((g) => loadGame(g.slug))))
}

export function peekAllGames(): TrophyList[] | undefined {
  const all = catalog.value?.games.map((g) => peekGame(g.slug))
  return all?.every((list) => list !== undefined) ? (all as TrophyList[]) : undefined
}
