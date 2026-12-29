import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ORIGIN } from '../../site.config'
import type { PageMeta } from '../lib/meta'

/**
 * O HTML de cada página já nasce com o título certo; isto o mantém certo ao
 * navegar dentro do app, onde a página não recarrega.
 */
export function usePageMeta({ title, description }: PageMeta) {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
    const base = import.meta.env.BASE_URL.replace(/\/$/, '')
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute('href', `${ORIGIN}${base}${pathname}`)
  }, [title, description, pathname])
}
