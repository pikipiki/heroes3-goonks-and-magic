import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import { recoveryMessage } from './recoveryMessage'
import type { RecoveryInfo } from '../browser/recovery-progress.mjs'
import type { MessageKey } from '../i18n/messages'

const SEARCHING: RecoveryInfo = {
  phase: 'opening',
  error: undefined,
  save: undefined,
  scenario: undefined,
  busy: true,
  canDismiss: true,
  requiresReload: false,
}

function translate(messageKey: MessageKey): string {
  return readMessage(messageKey, 'en')
}

function messageOf(changes: Partial<RecoveryInfo>): string {
  return recoveryMessage({ ...SEARCHING, ...changes }, { translate })
}

it.each<[RecoveryInfo['phase'], string]>([
  ['opening', 'Looking for the latest save on this device…'],
  ['idle', 'Looking for the latest save on this device…'],
  ['selecting', 'Looking for the latest save on this device…'],
  ['failed', 'Looking for the latest save on this device…'],
  ['done', 'Looking for the latest save on this device…'],
  ['dismissed', 'Looking for the latest save on this device…'],
  ['ready', 'Resuming your latest save…'],
  ['starting', 'Loading your latest save…'],
  ['custom-opening', 'Preparing game options…'],
  ['custom-configuring', 'Preparing game options…'],
  ['returning', 'Returning to the main menu…'],
])('explains the step %s', (phase, expected) => {
  expect(messageOf({ phase })).toBe(expected)
})

it('names the scenario which is about to start', () => {
  expect(messageOf({ phase: 'ready', scenario: 'Arrogance' })).toBe('Arrogance')
})

it('shows the reason of a failure first', () => {
  expect(messageOf({ phase: 'failed', error: 'No save' })).toBe('No save')
})
