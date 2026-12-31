import { beforeEach, describe, expect, it, vi } from 'vitest'
import { detectLang, pickText } from '../src/i18n'
import { en } from '../src/i18n/en'
import { pt } from '../src/i18n/pt'
import { fromLegacyHash } from '../src/lib/routes'
import { gameMeta } from '../src/lib/meta'
import { shortPlatforms } from '../src/lib/platforms'
import { catalogProgress } from '../src/lib/stats'
import { countDone } from '../src/lib/challenges'
import type { CatalogEntry, Challenge } from '../src/data/types'

describe('endereços antigos', () => {
  it('leva cada um para o novo', () => {
    expect(fromLegacyHash('#/jogo/mario-kart-8')).toBe('/game/mario-kart-8/')
    expect(fromLegacyHash('#/sorteio')).toBe('/draw/')
    expect(fromLegacyHash('#/pendentes')).toBe('/pending/')
    expect(fromLegacyHash('#/desafios')).toBe('/challenges/')
    expect(fromLegacyHash('#/ajustes')).toBe('/settings/')
    expect(fromLegacyHash('#/')).toBe('/')
  })

  it('não mexe em hash que não é endereço', () => {
    expect(fromLegacyHash('')).toBeUndefined()
    expect(fromLegacyHash('#anteriores')).toBeUndefined()
  })

  it('não deixa um link forjado sair do site', () => {
    expect(fromLegacyHash('#//evil.example')).toBe('/')
    expect(fromLegacyHash('#/jogo/..')).toBe('/')
  })
})

describe('idioma', () => {
  it('é inglês para quem não é de português', () => {
    expect(detectLang(null, ['fr-FR', 'pt-BR'])).toBe('en')
    expect(detectLang(null, [])).toBe('en')
  })

  it('segue o navegador em português e respeita a escolha gravada', () => {
    expect(detectLang(null, ['pt-BR'])).toBe('pt')
    expect(detectLang('en', ['pt-BR'])).toBe('en')
  })

  it('aceita o texto antigo, de uma língua só', () => {
    expect(pickText('Variety Pack', 'en')).toBe('Variety Pack')
    expect(pickText({ en: 'a', pt: 'b' }, 'pt')).toBe('b')
  })

  it('tem Sobre e Privacidade do mesmo tamanho nas duas línguas', () => {
    for (const page of ['about', 'privacy'] as const) {
      const shape = (m: typeof en) => m[page].sections.map((s) => s.paragraphs.length)
      expect(shape(pt)).toEqual(shape(en))
    }
  })
})

describe('página de jogo', () => {
  it('resume a plataforma sem confundir Switch com Switch 2', () => {
    expect(shortPlatforms('Nintendo Switch 2')).toBe('Switch 2')
    expect(shortPlatforms('Nintendo Switch / Nintendo Switch 2')).toBe('Switch / Switch 2')
    expect(shortPlatforms('Wii U')).toBe('Wii U')
  })

  it('põe jogo e plataforma no título', () => {
    expect(gameMeta({ title: 'ARMS', targetPlatform: 'Nintendo Switch' }, 25).title).toBe(
      'ARMS Trophy List (Switch) – Pantheon',
    )
  })

  it('acende a Platina só com a lista base completa', () => {
    const entry = { trophyIds: ['A-001', 'A-002'], platinumId: 'A-003', total: 3 } as CatalogEntry
    expect(catalogProgress(entry, { earned: { 'A-001': 1 } })).toMatchObject({ earned: 1, complete: false })
    expect(catalogProgress(entry, { earned: { 'A-001': 1, 'A-002': 2 } })).toMatchObject({
      earned: 3,
      complete: true,
    })
  })
})

describe('desafio de completar jogos', () => {
  const day = (iso: string) => new Date(`${iso}T12:00:00`).getTime()
  const challenge: Challenge = {
    id: '2027-01-1',
    title: 'x',
    condition: 'x',
    start: '2027-01-01',
    end: '2027-01-31',
    levels: { mortal: 1, heroi: 2, divino: 3 },
    countBy: 'complete',
    pool: ['A', 'B'].map((trophyId) => ({ slug: 'g', trophyId })),
  }
  const done = (earned: Record<string, number>, resumed?: { from: number; to: number }[]) =>
    countDone(challenge, {
      version: 1,
      games: { g: { earned } },
      challenges: { '2027-01-1': { ignored: [], resumed } },
    })

  it('conta pelo último troféu, seja quando for que o jogo começou', () => {
    expect(done({ A: day('2026-03-10'), B: day('2027-01-31') })).toBe(1)
    expect(done({ A: day('2027-01-05'), B: day('2027-01-06') })).toBe(1)
  })

  it('não conta jogo com pendente, nem completado fora do mês', () => {
    expect(done({})).toBe(0)
    expect(done({ B: day('2027-01-10') })).toBe(0)
    expect(done({ A: day('2026-03-10'), B: day('2026-12-31') })).toBe(0)
    expect(done({ A: day('2027-01-10'), B: day('2027-02-01') })).toBe(0)
  })

  it('conta o que foi completado numa retomada', () => {
    const resumed = [{ from: day('2027-03-01'), to: day('2027-03-31') }]
    expect(done({ A: day('2027-01-10'), B: day('2027-03-10') }, resumed)).toBe(1)
  })
})

describe('progresso guardado', () => {
  const store = new Map<string, string>()
  beforeEach(() => {
    store.clear()
    vi.resetModules()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    })
  })

  it('lê o que a versão anterior gravou, sem perder nada', async () => {
    const saved = {
      version: 1,
      games: { bayonetta: { earned: { 'BAY1-001': 1700000000000 }, startedAt: 1, shelf: 'main' } },
      challenges: { '2026-11-1': { ignored: ['bayonetta/BAY1-002'] } },
    }
    store.set('pantheon-progress-v1', JSON.stringify(saved))
    const { getState } = await import('../src/store/progress')
    expect(getState()).toEqual(saved)
  })

  it('exporta e importa o mesmo progresso', async () => {
    const { toggleTrophy, getState, clearAll, replaceState } = await import('../src/store/progress')
    const { buildBackup, parseBackup } = await import('../src/store/backup')
    toggleTrophy('arms', 'ARMS-001')
    const before = getState()
    const file = JSON.stringify(buildBackup())
    clearAll()
    expect(getState().games).toEqual({})
    replaceState(parseBackup(file).progress)
    expect(getState().games).toEqual(JSON.parse(JSON.stringify(before.games)))
  })

  it('recusa arquivo que não é backup', async () => {
    const { parseBackup } = await import('../src/store/backup')
    expect(() => parseBackup('{}')).toThrow()
    expect(() => parseBackup('não é json')).toThrow()
  })
})
