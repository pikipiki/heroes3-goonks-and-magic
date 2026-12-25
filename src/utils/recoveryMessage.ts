import { scenarioTitle } from '../browser/scenario-title.mjs'
import type { RecoveryInfo } from '../browser/recovery-progress.mjs'
import type { Wording } from './gameText.types'

export function recoveryMessage(
  { error, phase, scenario }: RecoveryInfo,
  { translate }: Pick<Wording, 'translate'>,
): string {
  if (error) {
    return error
  }

  switch (phase) {
    case 'returning':
      return translate('recovery.returning')
    case 'custom-opening':
    case 'custom-configuring':
      return translate('recovery.preparing')
    case 'starting':
      return translate('recovery.starting')
    case 'ready':
      return scenario ? scenarioTitle(scenario) : translate('recovery.resuming')
    case 'dismissed':
    case 'done':
    case 'failed':
    case 'idle':
    case 'opening':
    case 'selecting':
      return translate('recovery.searching')
  }
}
