import { createStateStore } from './engine/state-store.mjs'
import { getLanguage } from './i18n.mjs'
const LANGUAGE_EVENT = 'goonk-language'
const languageSource = {
  read: getLanguage,
  subscribe(listener) {
    window.addEventListener(LANGUAGE_EVENT, listener)
    return () => window.removeEventListener(LANGUAGE_EVENT, listener)
  },
}
export function createScreenServices(send) {
  const state = createStateStore({})
  return {
    services: { state, language: languageSource, send },
    publish: state.publish,
  }
}
