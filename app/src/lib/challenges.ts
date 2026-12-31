import type { Challenge } from '../data/types'
import type { ProgressState, ResumeWindow } from '../store/progress'

/**
 * Regras de tempo e contagem dos desafios.
 *
 * Um desafio vale no seu mês e, se for retomado depois, também nos períodos de
 * retomada. Troféu obtido fora de todos eles não conta. Os arquivos em
 * `challenges/` nunca são apagados, e o progresso sai das datas dos troféus:
 * isso, mais os períodos guardados no progresso, é todo o histórico.
 */

/** O mês do desafio, em datas AAAA-MM-DD no fuso do aparelho: o mês do jogador. */
export function monthWindow(c: Challenge): ResumeWindow {
  const from = new Date(`${c.start}T00:00:00`).getTime()
  const to = new Date(`${c.end}T00:00:00`).getTime() + 86_400_000
  return { from, to }
}

/** O mês original seguido de cada retomada. */
export function windowsOf(c: Challenge, progress: ProgressState): ResumeWindow[] {
  return [monthWindow(c), ...(progress.challenges?.[c.id]?.resumed ?? [])]
}

export function inWindows(at: number, windows: ResumeWindow[]): boolean {
  return windows.some((w) => at >= w.from && at < w.to)
}

/** Troféus do pool obtidos dentro de algum período do desafio. */
export function earnedInWindows(c: Challenge, progress: ProgressState) {
  const windows = windowsOf(c, progress)
  return c.pool.filter(({ slug, trophyId }) => {
    const at = progress.games[slug]?.earned[trophyId]
    return at !== undefined && inWindows(at, windows)
  })
}

/**
 * Jogos com todos os troféus do pool obtidos, o último deles dentro de algum
 * período do desafio. Quando os outros vieram não importa.
 */
export function completedInWindows(c: Challenge, progress: ProgressState): string[] {
  const windows = windowsOf(c, progress)
  const last = new Map<string, number>()
  for (const { slug, trophyId } of c.pool) {
    // Um pendente basta para o jogo não estar completo: Infinity não cabe em período algum.
    const at = progress.games[slug]?.earned[trophyId] ?? Infinity
    last.set(slug, Math.max(last.get(slug) ?? 0, at))
  }
  return [...last].filter(([, at]) => inWindows(at, windows)).map(([slug]) => slug)
}

/** O que os níveis medem: troféus obtidos, jogos distintos ou jogos completados (`countBy`). */
export function countDone(c: Challenge, progress: ProgressState): number {
  if (c.countBy === 'complete') return completedInWindows(c, progress).length
  const earned = earnedInWindows(c, progress)
  return c.countBy === 'game' ? new Set(earned.map((p) => p.slug)).size : earned.length
}

/** Concluído é chegar ao Divino. */
export function isConcluded(c: Challenge, progress: ProgressState): boolean {
  return countDone(c, progress) >= c.levels.divino
}

/** A retomada em curso, se houver. */
export function openResume(
  c: Challenge,
  progress: ProgressState,
  now: number,
): ResumeWindow | undefined {
  return progress.challenges?.[c.id]?.resumed?.find((w) => now >= w.from && now < w.to)
}

/** Fim do mês corrente no fuso do aparelho: até lá vale uma retomada. */
export function endOfMonth(now: number): number {
  const d = new Date(now)
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()
}

/** "novembro de 2026", "November 2026". */
export function monthLabel(c: Challenge, locale: string): string {
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(`${c.start}T00:00:00`),
  )
}
