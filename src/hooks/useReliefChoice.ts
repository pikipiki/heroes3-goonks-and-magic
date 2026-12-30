import { useSyncExternalStore } from 'react'
import {
  RELIEF_PREFERENCE_EVENT,
  reliefPreferences,
} from '../browser/relief-preferences.mjs'
import type { ReliefChoice } from '../browser/relief-preferences.types.mjs'

function subscribeToChoice(listener: () => void): () => void {
  function unsubscribe(): void {
    window.removeEventListener(RELIEF_PREFERENCE_EVENT, listener)
  }

  window.addEventListener(RELIEF_PREFERENCE_EVENT, listener)

  return unsubscribe
}

function readChoice(): ReliefChoice {
  return reliefPreferences().choice
}

export function useReliefChoice(): ReliefChoice {
  return useSyncExternalStore(subscribeToChoice, readChoice)
}
