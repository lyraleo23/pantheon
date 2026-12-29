import { useRef, useState } from 'react'
import { useCatalog } from '../hooks/useCatalog'
import { usePageMeta } from '../hooks/usePageMeta'
import { LANGS, setLang, useLang, useMessages } from '../i18n'
import { clearAll, replaceState, useProgress } from '../store/progress'
import {
  replacePrefs,
  setDefaultStatus,
  setRevealByDefault,
  STATUS_FILTERS,
  usePrefs,
} from '../store/prefs'
import { downloadBackup, parseBackup, summarise, type ParsedBackup } from '../store/backup'
import { catalogProgress } from '../lib/stats'
import { pageMeta } from '../lib/meta'
import { ROUTES } from '../lib/routes'
import { EMPTY_GAME } from '../store/progress'
import { formatDate } from '../lib/format'
import { Modal } from '../components/Modal'

/**
 * O Safari apaga o que o site guardou depois de dias sem visita, menos no app
 * instalado. No iPhone todo navegador é Safari por baixo.
 */
function storageMayExpire(): boolean {
  if (typeof navigator === 'undefined') return false
  const safari = /iPhone|iPad/.test(navigator.userAgent) || /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
  return safari && !window.matchMedia('(display-mode: standalone)').matches
}

export function SettingsPage() {
  const t = useMessages()
  const lang = useLang()
  usePageMeta(pageMeta(ROUTES.settings))
  const { games, generatedAt } = useCatalog()
  const state = useProgress()
  const prefs = usePrefs()
  const fileInput = useRef<HTMLInputElement>(null)

  const [pending, setPending] = useState<ParsedBackup | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  async function handleFile(file: File) {
    try {
      setPending(parseBackup(await file.text()))
      setMessage(null)
    } catch (error) {
      setMessage({ kind: 'error', text: (error as Error).message })
    }
  }

  function applyImport() {
    if (!pending) return
    const { games, trophies } = summarise(pending.progress)
    replaceState(pending.progress)
    replacePrefs(pending.prefs)
    setPending(null)
    setMessage({ kind: 'ok', text: t.settings.restored(games, trophies) })
  }

  const mine = summarise(state)
  const platinums = games.filter(
    (entry) => catalogProgress(entry, state.games[entry.slug] ?? EMPTY_GAME).complete,
  ).length

  return (
    <>
      <header className="header">
        <div className="header__titles">
          <h1>{t.settings.title}</h1>
        </div>
      </header>

      <div className="page">
        <h2 className="section-title">{t.settings.language}</h2>
        <div className="chip-grid">
          {LANGS.map(({ value, label, html }) => (
            <button
              key={value}
              type="button"
              lang={html}
              className={lang === value ? 'chip-option is-active' : 'chip-option'}
              onClick={() => setLang(value)}
              aria-pressed={lang === value}
            >
              {label}
            </button>
          ))}
        </div>

        <h2 className="section-title">{t.settings.progress}</h2>
        <section className="card">
          <p style={{ margin: 0 }}>
            {t.settings.summary(mine.trophies, mine.games, platinums)}
          </p>
          <p className="hint" style={{ marginBottom: 0 }}>
            {t.settings.progressHint}
          </p>
          {storageMayExpire() && (
            <p className="hint" style={{ marginBottom: 0 }}>
              ⚠️ {t.settings.safariHint}
            </p>
          )}
        </section>

        <h2 className="section-title">{t.settings.display}</h2>
        <section className="card">
          <p className="hint" style={{ marginTop: 0 }}>
            {t.settings.filterHint}
          </p>
          <div className="chip-grid">
            {STATUS_FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                className={prefs.defaultStatus === value ? 'chip-option is-active' : 'chip-option'}
                onClick={() => setDefaultStatus(value)}
                aria-pressed={prefs.defaultStatus === value}
              >
                {t.status[value]}
              </button>
            ))}
          </div>
          <p className="hint">
            {t.settings.secretsHint}
          </p>
          <div className="chip-grid">
            {[false, true].map((value) => (
              <button
                key={String(value)}
                type="button"
                className={prefs.revealSecrets === value ? 'chip-option is-active' : 'chip-option'}
                onClick={() => setRevealByDefault(value)}
                aria-pressed={prefs.revealSecrets === value}
              >
                {value ? t.settings.secretsShown : t.settings.secretsHidden}
              </button>
            ))}
          </div>
        </section>

        <h2 className="section-title">{t.settings.backup}</h2>
        <div className="stack">
          <button type="button" className="btn btn--block" onClick={downloadBackup}>
            {t.settings.exportBackup}
          </button>
          <button
            type="button"
            className="btn btn--block"
            onClick={() => fileInput.current?.click()}
          >
            {t.settings.importBackup}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              // Zera o input: escolher o mesmo arquivo de novo precisa disparar.
              event.target.value = ''
              if (file) void handleFile(file)
            }}
          />

          {message && (
            <p
              className="hint"
              style={{ color: message.kind === 'error' ? 'var(--danger)' : 'var(--accent)' }}
            >
              {message.text}
            </p>
          )}
        </div>

        <h2 className="section-title">{t.settings.danger}</h2>
        <button
          type="button"
          className="btn btn--danger btn--block"
          onClick={() => setConfirmClear(true)}
          disabled={mine.games === 0}
        >
          {t.settings.clear}
        </button>

        <h2 className="section-title">{t.settings.about}</h2>
        <section className="card">
          <p className="hint" style={{ margin: 0 }}>
            {t.settings.aboutText(
              generatedAt ? formatDate(Date.parse(generatedAt), t.locale) : '—',
              games.length,
            )}
          </p>
        </section>
      </div>

      {pending && (
        <Modal
          title={t.settings.replaceTitle}
          confirmLabel={t.settings.replace}
          danger
          onCancel={() => setPending(null)}
          onConfirm={applyImport}
        >
          <p style={{ marginTop: 0 }}>
            {t.settings.replaceBody(
              summarise(pending.progress).trophies,
              summarise(pending.progress).games,
            )}
          </p>
          <p className="hint" style={{ marginBottom: 0 }}>
            {t.settings.replaceHint(mine.trophies, mine.games)}
          </p>
        </Modal>
      )}

      {confirmClear && (
        <Modal
          title={t.settings.clearTitle}
          confirmLabel={t.settings.clearConfirm}
          danger
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            clearAll()
            setConfirmClear(false)
            setMessage({ kind: 'ok', text: t.settings.cleared })
          }}
        >
          <p className="hint" style={{ margin: 0 }}>
            {t.settings.clearBody(mine.trophies)}
          </p>
        </Modal>
      )}
    </>
  )
}
