import { upgradableTroops } from '../browser/hill-fort-choice.mjs'
import { fillMessage } from './gameText'
import type {
  FortOperation,
  FortQuote,
  FortTroop,
} from '../browser/engine/hill-fort-schema.mjs'
import type { FortSession } from '../browser/hill-fort-choice.mjs'
import type { Wording } from './blacksmithView.types'
import type {
  FortButton,
  FortTroopView,
  HillFortView,
} from './hillFortView.types'

type Translate = Wording['translate']

const CHANGED = 'changed'
const DONE = 'done'

function selectedCost(
  { units }: FortQuote,
  selected: readonly number[],
): readonly number[] {
  const total: number[] = []

  for (const { slot, cost = [] } of units) {
    if (selected.includes(slot)) {
      cost.forEach((amount, index) => {
        total[index] = (total[index] ?? 0) + amount
      })
    }
  }

  return total
}

function canPay(
  cost: readonly number[],
  resources: readonly number[] = [],
): boolean {
  return cost.every(
    (amount, index) => amount >= 0 && amount <= (resources[index] ?? 0),
  )
}

function detailsOf(troop: FortTroop, translate: Translate): string {
  if (troop.available) {
    return troop.targetName ?? ''
  }

  return translate(troop.limited ? 'hillFort.limited' : 'hillFort.maximum')
}

function troopsOf(
  { fort, selected, confirming, pending }: FortSession,
  translate: Translate,
): readonly FortTroopView[] {
  const locked = !fort.turn || pending !== null || confirming

  return fort.hillFort.units.map((troop) => {
    const { slot, name, count, available, cost = [] } = troop

    return {
      slot,
      name,
      label: `${name} × ${count}`,
      details: detailsOf(troop, translate),
      cost: available ? cost : null,
      checked: selected.includes(slot),
      disabled: locked || !available,
    }
  })
}

function outcomeText(
  { status, completedSteps = 0 }: FortOperation,
  translate: Translate,
): string {
  if (status === CHANGED) {
    return translate('hillFort.changed')
  }

  const message = status === DONE ? 'hillFort.done' : 'hillFort.interrupted'

  return fillMessage(translate(message), completedSteps)
}

function statusOf(
  { selected, pending, outcome }: FortSession,
  affordable: boolean,
  translate: Translate,
): string {
  if (pending !== null) {
    return translate('hillFort.upgrading')
  }

  if (selected.length > 0 && !affordable) {
    return translate('hillFort.tooExpensive')
  }

  return outcome ? outcomeText(outcome, translate) : ''
}

function secondaryButton(
  { fort, selected, confirming, pending }: FortSession,
  translate: Translate,
): FortButton {
  const available = upgradableTroops(fort.hillFort).length
  const isAll = available > 0 && available === selected.length
  const toggle = isAll ? 'hillFort.uncheckAll' : 'hillFort.checkAll'

  return {
    label: translate(confirming ? 'common.cancel' : toggle),
    disabled: !fort.turn || pending !== null || available === 0,
  }
}

export function hillFortView(
  session: FortSession,
  translate: Translate,
): HillFortView {
  const { fort, selected, confirming, pending } = session
  const { hillFort, turn, resources } = fort
  const total = selectedCost(hillFort, selected)
  const affordable = canPay(total, resources)
  const count = selected.length
  const isEmpty = upgradableTroops(hillFort).length === 0

  return {
    title: hillFort.title,
    help: translate(isEmpty ? 'hillFort.nothing' : 'hillFort.help'),
    troops: troopsOf(session, translate),
    heading: confirming
      ? translate('hillFort.confirmTitle')
      : fillMessage(translate('hillFort.selected'), count),
    total: count > 0 ? total : null,
    status: statusOf(session, affordable, translate),
    secondary: secondaryButton(session, translate),
    primary: {
      label: translate(confirming ? 'hillFort.confirm' : 'hillFort.upgrade'),
      disabled: !turn || pending !== null || count === 0 || !affordable,
    },
    closeDisabled: pending !== null,
  }
}
