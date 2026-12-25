import { useSyncExternalStore } from 'react'
import { getLanguage } from '../browser/locale-state.mjs'
import type { Language } from '../browser/locale-state.mjs'

const LANGUAGE_EVENT = 'goonk-language'

function subscribeToLanguage(listener: () => void): () => void {
  function unsubscribe(): void {
    window.removeEventListener(LANGUAGE_EVENT, listener)
  }

  window.addEventListener(LANGUAGE_EVENT, listener)

  return unsubscribe
}

export function useLanguage(): Language {
  return useSyncExternalStore(subscribeToLanguage, getLanguage)
}
