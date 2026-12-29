import { useState } from 'react'
import type { Tier } from '../data/types'
import { useLists } from '../hooks/useCatalog'
import { usePageMeta } from '../hooks/usePageMeta'
import { useMessages, type Messages } from '../i18n'
import { EMPTY_GAME, revealToggle, toggleTrophy, useProgress } from '../store/progress'
import { usePrefs } from '../store/prefs'
import { TIERS, TIER_ICON } from '../lib/labels'
import { pageMeta } from '../lib/meta'
import { ROUTES } from '../lib/routes'
import { normalize } from '../lib/format'
import { collectPending, type PendingItem } from '../lib/pending'
import { TrophyRow } from '../components/TrophyRow'

type SortKey = 'game' | 'tier' | 'name' | 'platform'

const SORT_KEYS: SortKey[] = ['game', 'tier', 'name', 'platform']

/** Em qual bloco o item cai, conforme a ordenação escolhida. */
function groupOf(item: PendingItem, sort: SortKey, t: Messages): string {
  switch (sort) {
    case 'game':
      return item.game.title
    case 'tier':
      return `${TIER_ICON[item.trophy.tier]} ${t.tier[item.trophy.tier]}`
    case 'platform':
      return item.game.targetPlatform
    case 'name':
      // Ordem alfabética pura não pede cabeçalho.
      return ''
  }
}

function compare(a: PendingItem, b: PendingItem, sort: SortKey, t: Messages): number {
  if (sort === 'tier') {
    const byTier = TIERS.indexOf(a.trophy.tier) - TIERS.indexOf(b.trophy.tier)
    if (byTier !== 0) return byTier
  } else if (sort === 'name') {
    return a.trophy.name.localeCompare(b.trophy.name, t.locale)
  } else {
    const byGroup = groupOf(a, sort, t).localeCompare(groupOf(b, sort, t), t.locale)
    if (byGroup !== 0) return byGroup
  }

  // Dentro do bloco, o ID preserva a ordem original da lista do jogo.
  return a.trophy.id.localeCompare(b.trophy.id)
}

export function PendingPage() {
  const t = useMessages()
  usePageMeta(pageMeta(ROUTES.pending))
  const state = useProgress()
  const prefs = usePrefs()
  const { lists, error, loading } = useLists()

  const [query, setQuery] = useState('')
  const [tier, setTier] = useState<Tier | 'all'>('all')
  const [missable, setMissable] = useState(false)
  const [withDlc, setWithDlc] = useState(true)
  const [sort, setSort] = useState<SortKey>('game')

  // `undefined` = vale a escolha de cada jogo e, sem ela, o padrão de Ajustes.
  const [revealAll, setRevealAll] = useState<boolean>()
  const reveals = (item: PendingItem) =>
    revealAll ?? state.games[item.game.slug]?.revealSecrets ?? prefs.revealSecrets

  const items = collectPending(lists ?? [], state.games)
  const withSecrets = items
    .filter((i) => i.trophy.secret)
    .map((i) => state.games[i.game.slug] ?? EMPTY_GAME)
  const reveal = revealToggle(withSecrets, revealAll, prefs.revealSecrets)

  const visible = items
    .filter((item) => {
      if (!withDlc && item.pack) return false
      if (tier !== 'all' && item.trophy.tier !== tier) return false
      if (missable && !item.trophy.missable) return false

      if (query) {
        // Secreto ainda oculto só casa por ID: buscar pelo nome devolveria o
        // spoiler que o modo oculto existe para evitar.
        const hidden = item.trophy.secret && !reveals(item)
        const haystack = hidden
          ? item.trophy.id
          : `${item.trophy.name} ${item.trophy.description} ${item.trophy.id}`
        if (!normalize(haystack).includes(normalize(query))) return false
      }

      return true
    })
    .sort((a, b) => compare(a, b, sort, t))

  // Só os tiers que existem entre os pendentes viram chip.
  const tiersPresentes = TIERS.filter(
    (value) => value !== 'platinum' && items.some((i) => i.trophy.tier === value),
  )

  let lastGroup: string | null = null

  return (
    <>
      <header className="header">
        <div className="header__titles">
          <h1>{t.pending.title}</h1>
          <p className="header__sub">
            {loading ? t.common.loading : t.pending.summary(visible.length, items.length)}
          </p>
        </div>
      </header>

      <div className="page">
        {error && (
          <div className="empty">
            <div className="empty__icon">⚠️</div>
            <p className="empty__title">{t.common.listsFailed}</p>
            <p className="hint">{error.message}</p>
          </div>
        )}

        <div className="stack">
          <input
            className="input"
            type="search"
            placeholder={t.common.searchTrophy}
            aria-label={t.common.searchTrophy}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <div className="chip-grid">
            {SORT_KEYS.map((value) => (
              <button
                key={value}
                type="button"
                className={sort === value ? 'chip-option is-active' : 'chip-option'}
                onClick={() => setSort(value)}
                aria-pressed={sort === value}
              >
                {t.pending.sort[value]}
              </button>
            ))}
          </div>

          <div className="chip-grid">
            {tiersPresentes.map((value) => (
              <button
                key={value}
                type="button"
                className={tier === value ? 'chip-option is-active' : 'chip-option'}
                onClick={() => setTier(tier === value ? 'all' : value)}
                title={t.tier[value]}
                aria-label={t.common.filterBy(t.tier[value])}
                aria-pressed={tier === value}
              >
                {TIER_ICON[value]}
              </button>
            ))}
            <button
              type="button"
              className={missable ? 'chip-option is-active' : 'chip-option'}
              onClick={() => setMissable(!missable)}
              aria-pressed={missable}
            >
              {t.common.missable}
            </button>
            <button
              type="button"
              className={withDlc ? 'chip-option is-active' : 'chip-option'}
              onClick={() => setWithDlc(!withDlc)}
              aria-pressed={withDlc}
            >
              📦 DLC
            </button>
            {withSecrets.length > 0 && (
              <button
                type="button"
                className={reveal.on ? 'chip-option is-active' : 'chip-option'}
                onClick={() => setRevealAll(reveal.next)}
                aria-pressed={reveal.on}
              >
                {t.common.revealSecrets}
              </button>
            )}
          </div>
        </div>

        {!loading && !error && visible.length === 0 && (
          <div className="empty">
            <div className="empty__icon">{items.length === 0 ? '💎' : '🔍'}</div>
            <p className="empty__title">
              {items.length === 0 ? t.common.nothingPending : t.common.noTrophyMatch}
            </p>
            {items.length === 0 && <p className="hint">{t.common.nothingPendingHint}</p>}
          </div>
        )}

        <div className="trophy-list" style={{ marginTop: 16 }}>
          {visible.map((item) => {
            const group = groupOf(item, sort, t)
            const header = group && group !== lastGroup ? group : null
            lastGroup = group

            // Na ordenação por jogo o cabeçalho já diz de onde veio.
            const origem = [sort === 'game' ? null : item.game.title, item.pack]
              .filter(Boolean)
              .join(' · ')

            return (
              <div key={`${item.game.slug}-${item.trophy.id}`}>
                {header && <h2 className="section-title">{header}</h2>}
                <TrophyRow
                  trophy={item.trophy}
                  reveal={reveals(item)}
                  subtitle={origem || undefined}
                  onToggle={() => toggleTrophy(item.game.slug, item.trophy.id)}
                />
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
