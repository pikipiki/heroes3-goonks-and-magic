const localeKey = Symbol.for('heroes-goonk.locale-session')
const isLocaleSession = (value) =>
  typeof value === 'object' &&
  value !== null &&
  'language' in value &&
  'redraw' in value
function sharedSession() {
  const existing = Reflect.get(globalThis, localeKey)
  if (isLocaleSession(existing)) return existing
  const created = {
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
export const getLanguage = () => localeSession.language
