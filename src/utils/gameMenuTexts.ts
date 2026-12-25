import { readMessage } from '../i18n/messages'
import type { AutosaveStatus } from '../browser/autosave.mjs'
import type { GameMenuState } from '../browser/engine/game-menu-schema.mjs'
import type {
  MenuMovement,
  MenuStatus,
} from '../browser/game-menu-state.types.mjs'
import type { Language } from '../browser/locale-state.mjs'
import type { MenuSound } from '../browser/menu-sound.mjs'
import type { MessageKey } from '../i18n/messages'

const TIME_LOCALES: Readonly<Record<Language, string>> = {
  en: 'en-GB',
  fr: 'fr-FR',
}

function clockTime(time: number, language: Language): string {
  return new Date(time).toLocaleTimeString(TIME_LOCALES[language])
}

export function autosaveText(
  status: AutosaveStatus | null,
  language: Language,
): string {
  if (status === null) {
    return readMessage('autosave.start', language)
  }

  const { phase, error, deferred, lastSaved } = status
  const name = readMessage('autosave.name', language)

  if (phase === 'error') {
    return `${name} ${error}`
  }

  if (phase === 'saving') {
    return readMessage('autosave.saving', language)
  }

  const time = lastSaved ? clockTime(lastSaved, language) : null

  if (deferred) {
    const battle = readMessage('autosave.deferred', language)

    return time
      ? `${battle} · ${readMessage('autosave.last', language)} ${time}`
      : battle
  }

  return time
    ? `${name} ${time} · ${readMessage('autosave.cycle', language)}`
    : readMessage('autosave.waiting', language)
}

export function statusText(
  status: MenuStatus | null,
  language: Language,
): string {
  if (status === null) {
    return ''
  }

  const { news, detail } = status

  return news
    ? `${readMessage(`menuNews.${news}`, language)} ${detail}`.trim()
    : detail
}

export function soundHealth(
  { muted, phase }: MenuSound,
  { soundVolume, musicVolume }: GameMenuState,
): MessageKey {
  if (muted) {
    return 'soundHealth.muted'
  }

  const isSuspended = phase === 'paused' || phase === 'closed'

  if (isSuspended || phase === 'loading') {
    return `soundHealth.${phase}`
  }

  const isSilent = soundVolume === 0 && musicVolume === 0

  return isSilent ? 'soundHealth.silent' : 'soundHealth.ready'
}

export function enemyMovementHelp({
  hideEnemyMoves,
  moveTime,
}: MenuMovement): MessageKey {
  if (hideEnemyMoves) {
    return 'mapSettings.enemyHidden'
  }

  return moveTime === 0 ? 'mapSettings.enemyInstant' : 'mapSettings.enemyShown'
}

export function movementHealth({ ready, pending }: MenuMovement): MessageKey {
  if (!ready) {
    return 'mapSettings.loading'
  }

  return pending ? 'mapSettings.applying' : 'mapSettings.saved'
}
