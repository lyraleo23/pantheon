import type { Tier, TrophyType } from '../data/types'

/** Os nomes de tier, tipo e origem ficam em `i18n/`, por idioma. */
export const TIERS: Tier[] = ['bronze', 'silver', 'gold', 'platinum']

export const TIER_ICON: Record<Tier, string> = {
  bronze: '🥉',
  silver: '🥈',
  gold: '🥇',
  platinum: '💎',
}

export const TYPES: TrophyType[] = [
  'story',
  'exploration',
  'challenge',
  'collection',
  'sidequest',
  'boss',
  'mechanic',
  'minigame',
  'postgame',
  'multiplayer',
]
