/**
 * Endereços do app. Todos terminam em `/` porque cada um é uma pasta com
 * `index.html` na hospedagem: sem a barra, ela responderia com um redirecionamento.
 */
export const ROUTES = {
  home: '/',
  challenges: '/challenges/',
  draw: '/draw/',
  pending: '/pending/',
  settings: '/settings/',
  about: '/about/',
  privacy: '/privacy/',
}

export function gamePath(slug: string): string {
  return `/game/${slug}/`
}

const LEGACY: Record<string, string> = {
  sorteio: ROUTES.draw,
  pendentes: ROUTES.pending,
  desafios: ROUTES.challenges,
  ajustes: ROUTES.settings,
}

/**
 * Até a versão 1 os endereços viviam depois do `#` (`#/jogo/<slug>`). Devolve o
 * novo, ou `undefined` quando o hash não é um deles.
 */
export function fromLegacyHash(hash: string): string | undefined {
  if (!hash.startsWith('#/')) return undefined
  const [section = '', slug = ''] = hash.slice(2).split(/[/?]/)
  if (section === 'jogo' && /^[a-z0-9-]+$/.test(slug)) return gamePath(slug)
  return LEGACY[section] ?? ROUTES.home
}
