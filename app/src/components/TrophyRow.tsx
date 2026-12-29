import { useState, type ReactNode } from 'react'
import type { Trophy } from '../data/types'
import { useMessages } from '../i18n'
import { TIER_ICON } from '../lib/labels'
import { formatDate } from '../lib/format'
import { CheckIcon } from './icons'

interface Props {
  trophy: Trophy
  earnedAt?: number
  /**
   * A Platina não é marcável: ela acende sozinha quando o resto da lista base
   * está completo, então a caixa dela fica travada.
   */
  derived?: boolean
  /** "Revelar secretos" ligado no jogo inteiro. */
  reveal: boolean
  /** De onde o troféu veio, quando a linha aparece fora da página do jogo. */
  subtitle?: string
  /** Ação extra no fim da linha, fora do alvo que abre o detalhe. */
  aside?: ReactNode
  /** Linha apagada: está ali só porque o jogador pediu para ver. */
  muted?: boolean
  onToggle: () => void
}

export function TrophyRow({
  trophy,
  earnedAt,
  derived,
  reveal,
  subtitle,
  aside,
  muted,
  onToggle,
}: Props) {
  const t = useMessages()
  // `null` = segue o padrão; o toque no corpo é que grava uma escolha manual.
  const [override, setOverride] = useState<boolean | null>(null)
  const [revealedHere, setRevealedHere] = useState(false)

  // Troféu obtido não tem mais spoiler para proteger.
  const hidden = trophy.secret && !reveal && !revealedHere && earnedAt === undefined
  const earned = earnedAt !== undefined

  // O que falta fica legível de cara; o que já foi conquistado se cala.
  const open = override ?? !earned

  function handleToggle() {
    // Zerar o override devolve a linha ao padrão: marcar fecha, desmarcar reabre.
    setOverride(null)
    onToggle()
  }

  return (
    <div
      className={['trophy', earned && 'is-earned', muted && 'is-muted'].filter(Boolean).join(' ')}
      style={{ ['--tier-color' as string]: `var(--${trophy.tier})` }}
    >
      <div className="trophy__head">
        <button
          type="button"
          className="trophy__toggle"
          onClick={handleToggle}
          disabled={derived}
          aria-pressed={earned}
          aria-label={
            derived
              ? t.trophy.platinumLocked
              : t.trophy.mark(hidden ? t.trophy.hiddenLower : trophy.name)
          }
          title={derived ? t.trophy.platinumTitle : undefined}
        >
          <CheckIcon />
        </button>

        <button
          type="button"
          className="trophy__body"
          onClick={() => setOverride(!open)}
          aria-expanded={open}
        >
          <span aria-hidden="true">{TIER_ICON[trophy.tier]}</span>
          <span className="trophy__label">
            <span className={hidden ? 'trophy__name is-hidden' : 'trophy__name'}>
              {hidden ? t.trophy.hidden : trophy.name}
            </span>
            {subtitle && <span className="trophy__sub">{subtitle}</span>}
          </span>
          <span className="trophy__flags">
            {trophy.missable && <span title={t.trophy.missable}>⚠️</span>}
            {trophy.secret && <span title={t.trophy.secret}>🔒</span>}
          </span>
        </button>

        {aside}
      </div>

      {open && (
        <div className="trophy__detail">
          {hidden ? (
            <>
              <p className="hint" style={{ margin: 0 }}>
                {t.trophy.hiddenHint}
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => setRevealedHere(true)}
                >
                  {t.trophy.revealAnyway}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="trophy__desc" style={{ margin: 0 }}>
                {trophy.description}
              </p>
              <p className="trophy__field" style={{ margin: 0 }}>
                <b>{t.trophy.verify}</b> {trophy.verification}
              </p>
              <p className="trophy__field" style={{ margin: 0 }}>
                <b>{trophy.id}</b> · {t.tier[trophy.tier]} · {t.type[trophy.type]}
                {trophy.origin !== 'original' &&
                  ` · ${t.origin[trophy.origin]}${trophy.originId ? `: ${trophy.originId}` : ''}`}
              </p>
              {trophy.notes && <p className="trophy__note">{trophy.notes}</p>}
            </>
          )}

          {earned && <p className="trophy__earned-at">{t.trophy.earnedOn(formatDate(earnedAt, t.locale))}</p>}
        </div>
      )}
    </div>
  )
}
