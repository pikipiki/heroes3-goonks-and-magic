export type Language = 'en' | 'fr'

export interface LocaleSession {
  language: Language
  initialized: boolean
  redraw: () => void
  engineLanguage?: string
  observer?: MutationObserver | null
  pendingStart?: boolean
}

const localeKey = Symbol.for('heroes-goonk.locale-session')

const isLocaleSession = (value: unknown): value is LocaleSession =>
  typeof value === 'object' &&
  value !== null &&
  'language' in value &&
  'redraw' in value

function sharedSession(): LocaleSession {
  const existing: unknown = Reflect.get(globalThis, localeKey)
  if (isLocaleSession(existing)) return existing

  const created: LocaleSession = {
    language: 'en',
    initialized: false,
    redraw: () => {},
  }
  Reflect.set(globalThis, localeKey, created)

  return created
}

export const localeSession = sharedSession()

if (!localeSession.initialized) {
  localeSession.initialized = true
  try {
    localeSession.language =
      localStorage.getItem('heroes-goonk.language') === 'fr' ? 'fr' : 'en'
  } catch {}

  localeSession.engineLanguage = localeSession.language
}

export const getLanguage = (): Language => localeSession.language
