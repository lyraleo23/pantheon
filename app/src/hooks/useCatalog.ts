import { loadAllGames, loadCatalog, peekAllGames, peekCatalog } from '../data/catalog'
import { useAsync } from './useAsync'

export function useCatalog() {
  const { data, error, loading } = useAsync(loadCatalog, [], peekCatalog)
  return { generatedAt: data?.generatedAt, games: data?.games ?? [], error, loading }
}

/** Todas as listas completas, para as telas que cruzam vários jogos. */
export function useLists() {
  const { data, error, loading } = useAsync(loadAllGames, [], peekAllGames)
  return { lists: data, error, loading }
}
