import { useEffect, useState } from 'react'

interface AsyncState<T> {
  data?: T
  error?: Error
  loading: boolean
}

/**
 * Consome uma promessa memorizada em `data/catalog.ts`. Deliberadamente sem
 * Suspense: são dois carregamentos no app inteiro e um estado de erro visível
 * poupa uma error boundary só para dizer "não carregou".
 *
 * `peek` devolve o que já está na memória: com ele a página nasce pronta, o que
 * o HTML pré-gerado exige e o botão de voltar agradece.
 */
export function useAsync<T>(
  factory: () => Promise<T>,
  deps: unknown[],
  peek?: () => T | undefined,
): AsyncState<T> {
  const start = (): AsyncState<T> => {
    const data = peek?.()
    return data === undefined ? { loading: true } : { data, loading: false }
  }
  const [state, setState] = useState<AsyncState<T>>(start)

  useEffect(() => {
    let active = true
    const initial = start()
    setState((current) => (current.data !== undefined && current.data === initial.data ? current : initial))
    if (!initial.loading) return

    factory().then(
      (data) => active && setState({ data, loading: false }),
      (error: unknown) => {
        if (!active) return
        setState({ error: error instanceof Error ? error : new Error(String(error)), loading: false })
      },
    )

    return () => {
      active = false
    }
    // A fábrica é recriada a cada render; quem manda são as deps de quem chama.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return state
}
