import type { CatalogEntry } from '../data/types'
import { en } from '../i18n/en'
import { ROUTES } from './routes'
import { shortPlatforms } from './platforms'

/** O que o Google e as prévias de link leem de cada página. Sempre em inglês. */
export interface PageMeta {
  title: string
  description: string
}

const SITE = 'Pantheon'

export const DEFAULT_META: PageMeta = {
  title: `${SITE} – Custom trophy lists for Nintendo games`,
  description:
    'Trophy lists for Nintendo Switch, Switch 2 and Wii U games that have no achievements. Bronze to Platinum, with progress tracking. Free, no account needed.',
}

const PAGES: Record<string, PageMeta> = {
  [ROUTES.home]: DEFAULT_META,
  [ROUTES.challenges]: {
    title: `Monthly Challenges – ${SITE}`,
    description:
      'Monthly trophy challenges across many Nintendo games, with three goals to reach: Mortal, Hero and Divine.',
  },
  [ROUTES.draw]: { title: `${en.draw.title} – ${SITE}`, description: 'A daily draw of trophies to go after.' },
  [ROUTES.pending]: { title: `${en.pending.title} – ${SITE}`, description: 'Every trophy you still have to earn.' },
  [ROUTES.settings]: { title: `${en.settings.title} – ${SITE}`, description: 'Language, display and backup.' },
  [ROUTES.about]: {
    title: `About – ${SITE}`,
    description: 'What Pantheon is, how its trophy lists are made, and who makes them.',
  },
  [ROUTES.privacy]: {
    title: `Privacy – ${SITE}`,
    description: 'Pantheon has no accounts, no ads and no analytics. Your progress stays in your browser.',
  },
}

export function pageMeta(path: string): PageMeta {
  return PAGES[path] ?? DEFAULT_META
}

export function gameMeta(game: Pick<CatalogEntry, 'title' | 'targetPlatform'>, total: number): PageMeta {
  const platforms = shortPlatforms(game.targetPlatform)
  return {
    title: `${game.title} Trophy List (${platforms}) – ${SITE}`,
    description: `A custom list of ${total} trophies for ${game.title} on ${platforms}, from Bronze to Platinum, with how to verify each one. Track your progress for free.`,
  }
}
