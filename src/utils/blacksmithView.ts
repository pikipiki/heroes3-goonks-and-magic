import { plainGameText } from '../browser/game-text.mjs'
import { fillMessage, formatAmount } from './gameText'
import type {
  BlacksmithState,
  MachineStats,
  MachineUpgrade,
} from '../browser/engine/blacksmith-schema.mjs'
import type {
  ForgePurchase,
  ForgeView,
  NamedValue,
} from './blacksmithView.types'
import type { Wording } from './gameText.types'

const STAT_NAMES: readonly (keyof MachineStats)[] = [
  'baseHealth',
  'healing',
  'damagePercent',
  'manaPerRound',
]

function comparedStats(
  { currentStats = {}, nextStats }: MachineUpgrade,
  { language, translate }: Wording,
): readonly NamedValue[] {
  function amountOf(
    name: keyof MachineStats,
    amount: number | undefined,
  ): string[] {
    if (amount === undefined) {
      return []
    }

    const unit = name === 'damagePercent' ? '%' : ''

    return [formatAmount(amount, language) + unit]
  }

  return STAT_NAMES.flatMap((name) => {
    const current = amountOf(name, currentStats[name])
    const next = amountOf(name, nextStats?.[name])

    return current.map((value) => ({
      name: translate(`machineStat.${name}`),
      value: [value, ...next].join(' → '),
    }))
  })
}

function notesOf(
  { upgrade, fleet }: BlacksmithState,
  { translate }: Wording,
): readonly string[] {
  const notes: string[] = []

  if (upgrade) {
    const { level, remaining } = upgrade

    notes.push(
      `${translate('forge.currentLevel')} ${level - 1} · ${translate('forge.upgradesLeft')} ${remaining}`,
    )
  }

  if (fleet) {
    notes.push(
      `${translate('forge.inStock')} · ${fleet.stock}`,
      `${translate('forge.owned')} · ${fleet.owned}`,
    )
  }

  return notes.length > 0 ? notes : [translate('forge.equip')]
}

function upgradeRefusal(
  { level, qualified, remaining }: MachineUpgrade,
  { translate }: Wording,
): string {
  if (remaining <= 0) {
    return translate('forge.dailyLimit')
  }

  return qualified
    ? translate('forge.notEnoughGold')
    : fillMessage(translate('forge.heroLevel'), level)
}

function refusalOf(
  { canBuy, alreadyOwned, upgrade, fleet }: BlacksmithState,
  wording: Wording,
): string {
  const { translate } = wording

  if (canBuy) {
    return ''
  }

  if (upgrade) {
    return upgradeRefusal(upgrade, wording)
  }

  if (fleet) {
    return translate(
      fleet.stock > 0 ? 'forge.notEnoughGold' : 'forge.outOfStock',
    )
  }

  return translate(alreadyOwned ? 'forge.alreadyOwned' : 'forge.requirements')
}

function purchaseLabel(
  { unit, upgrade, fleet }: BlacksmithState,
  { translate }: Wording,
): string {
  if (upgrade) {
    return `${translate('forge.upgrade')} ${upgrade.level}`
  }

  if (fleet) {
    return translate('forge.buyUnit')
  }

  return unit?.name
    ? `${translate('forge.buy')} ${plainGameText(unit.name)}`
    : translate('forge.buyMachine')
}

function extraUnitOf(
  { upgrade, fleet }: BlacksmithState,
  { language, translate }: Wording,
): ForgePurchase | null {
  if (!upgrade || !fleet) {
    return null
  }

  const price = formatAmount(fleet.cost, language)

  const label = `${translate('forge.buyUnit')} · ${price} ${translate('forge.goldUnit')}`
  const disabled = !fleet.canBuy

  return {
    label,
    disabled,
  }
}

export function blacksmithView(
  forge: BlacksmithState,
  wording: Wording,
): ForgeView {
  const { unit, cost = 0, canBuy = false, upgrade } = forge
  const { language, translate } = wording

  const machine = plainGameText(unit?.name || translate('forge.machine'))
  const statsTitle = translate(
    upgrade?.nextStats ? 'forge.levels' : 'forge.statistics',
  )
  const stats = upgrade ? comparedStats(upgrade, wording) : []
  const refusal = refusalOf(forge, wording)
  const label = purchaseLabel(forge, wording)
  const disabled = !canBuy
  const extraUnit = extraUnitOf(forge, wording)

  const shownNotes = notesOf(forge, wording)
  const shownPrice = formatAmount(cost, language)

  return {
    machine,
    notes: shownNotes,
    statsTitle,
    stats,
    price: shownPrice,
    refusal,
    purchase: { label, disabled },
    extraUnit,
  }
}
