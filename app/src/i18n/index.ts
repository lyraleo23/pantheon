import { useSyncExternalStore } from 'react'
import type { Localized } from '../data/types'
import { en, type Messages } from './en'
import { pt } from './pt'

export type { Messages }
export type Lang = 'en' | 'pt'

export const LANGS: { value: Lang; label: string; html: string }[] = [
  { value: 'en', label: 'English', html: 'en' },
  { value: 'pt', label: 'Português', html: 'pt-BR' },
]

const KEY = 'pantheon-lang-v1'
const MESSAGES: Record<Lang, Messages> = { en, pt }

/** Sem escolha gravada, segue o navegador; quem não é de português vê inglês. */
export function detectLang(saved: string | null, browser: readonly string[]): Lang {
  if (saved === 'en' || saved === 'pt') return saved
  return browser[0]?.toLowerCase().startsWith('pt') ? 'pt' : 'en'
}

function read(): Lang {
  // O HTML pré-gerado é sempre em inglês.
  if (typeof window === 'undefined') return 'en'
  let saved: string | null = null
  try {
    saved = localStorage.getItem(KEY)
  } catch {
    // Storage bloqueado: vale o idioma do navegador.
  }
  return detectLang(saved, navigator.languages ?? [navigator.language])
}

let lang = read()
const listeners = new Set<() => void>()

function applyToDocument() {
  if (typeof document === 'undefined') return
  document.documentElement.lang = LANGS.find((l) => l.value === lang)?.html ?? 'en'
}
applyToDocument()

export function setLang(next: Lang) {
  lang = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // Modo privado do Safari e afins: vale só nesta sessão.
  }
  applyToDocument()
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, () => lang, () => lang)
}

export function useMessages(): Messages {
  return MESSAGES[useLang()]
}

/** Fora de componente, como na mensagem de um erro lançado. */
export function getMessages(): Messages {
  return MESSAGES[lang]
}

/** Texto que vem dos dados. Os antigos são uma string só, igual nas duas línguas. */
export function pickText(text: Localized, to: Lang): string {
  return typeof text === 'string' ? text : text[to]
}
