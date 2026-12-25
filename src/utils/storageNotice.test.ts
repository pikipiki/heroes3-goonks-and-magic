import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import { storageNotice } from './storageNotice'
import type { StorageNotice } from '../browser/storage-cleanup.types.mjs'
import type { Language } from '../browser/locale-state.mjs'
import type { MessageKey } from '../i18n/messages'

const KIBIBYTES = 4096

function textOf(notice: StorageNotice, language: Language): string {
  function translate(messageKey: MessageKey): string {
    return readMessage(messageKey, language)
  }

  return storageNotice(notice, { language, translate })
}

it.each<[StorageNotice, string]>([
  [{ kind: 'none' }, ''],
  [{ kind: 'refused', reason: 'Disk removed' }, 'Disk removed'],
  [{ kind: 'clearing' }, 'Deleting game files…'],
  [{ kind: 'progress', count: 2, total: 9 }, 'Deleting game files… 2 / 9'],
])('writes the notice %j', (notice, expected) => {
  expect(textOf(notice, 'en')).toBe(expected)
})

it('explains what a cleanup removed and kept', () => {
  const notice: StorageNotice = { kind: 'cleared', bytes: KIBIBYTES }

  expect(textOf(notice, 'fr')).toMatch(
    /^4 Ko de données supprimées, .* réglages conservés\./u,
  )
  expect(textOf(notice, 'en')).toMatch(/^4 KB of data .* settings kept\./u)
})

it.each<[StorageNotice, RegExp]>([
  [{ kind: 'temporary' }, /^Temporary in-memory mode/u],
  [{ kind: 'unavailable' }, /^Game storage is unavailable/u],
])('warns the player about %j', (notice, expected) => {
  expect(textOf(notice, 'en')).toMatch(expected)
})
