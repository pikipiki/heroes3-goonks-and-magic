import type {
  ReliefChoice,
  ReliefPlace,
  ReliefPreferences,
} from './relief-preferences.types.mjs'
import type {
  PreferenceReader,
  PreferenceStorage,
} from './storage-platform.mjs'

export const RELIEF_PREFERENCE_EVENT = 'goonk-relief-preference'

const CHOICE_KEY = 'heroes-goonk.relief'
const PLACE_KEYS: Readonly<Record<ReliefPlace, string>> = {
  town: 'heroes-goonk.relief-town',
  battle: 'heroes-goonk.relief-battle',
  map: 'heroes-goonk.relief-map',
}

function readValue(
  storage: PreferenceReader | undefined,
  entryKey: string,
): unknown {
  try {
    return (storage ?? globalThis.localStorage).getItem(entryKey)
  } catch {
    return null
  }
}

export function reliefChoiceOf(value: unknown): ReliefChoice {
  if (value === 'light' || value === 'high') {
    return value
  }

  return 'off'
}

export function reliefPreferences(
  storage?: PreferenceReader,
): ReliefPreferences {
  const choice = reliefChoiceOf(readValue(storage, CHOICE_KEY))
  const places = {
    town: readValue(storage, PLACE_KEYS.town) !== 'false',
    battle: readValue(storage, PLACE_KEYS.battle) !== 'false',
    map: readValue(storage, PLACE_KEYS.map) !== 'false',
  }

  return { choice, places }
}

export function saveReliefPreferences(
  { choice, places }: ReliefPreferences,
  storage?: PreferenceStorage,
): void {
  try {
    const target = storage ?? globalThis.localStorage

    target.setItem(CHOICE_KEY, choice)
    target.setItem(PLACE_KEYS.town, String(places.town))
    target.setItem(PLACE_KEYS.battle, String(places.battle))
    target.setItem(PLACE_KEYS.map, String(places.map))
  } catch {
    return
  }

  globalThis.dispatchEvent(new Event(RELIEF_PREFERENCE_EVENT))
}

export function reliefQualityIn(
  { choice, places }: ReliefPreferences,
  place: ReliefPlace,
): 'light' | 'high' | undefined {
  if (choice === 'off' || !places[place]) {
    return undefined
  }

  return choice
}
