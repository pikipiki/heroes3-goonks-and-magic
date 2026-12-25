import { plainGameText } from '../browser/game-text.mjs'
import {
  findUnit,
  missingBuildingOf,
  recruitMaximum,
} from '../browser/recruitment-stock.mjs'
import { fillMessage } from './gameText'
import type { RecruitmentHallState } from '../browser/engine/recruitment-hall-schema.mjs'
import type { HallScreenState } from '../browser/recruitment-hall-state.mjs'
import type {
  HallUnit,
  RecruitmentFamily,
} from '../browser/recruitment-stock.mjs'
import type { MessageKey } from '../i18n/messages'
import type { Wording } from './gameText.types'
import type {
  HallFamilyView,
  HallFormView,
  HallOfferView,
  HallPriceView,
  HallPurchaseView,
  RecruitmentHallView,
  StatLine,
} from './recruitmentHallView.types'

type Translate = Wording['translate']

const RANKS = ['I', 'II', 'III', 'IV', 'V', 'VI']

export function stockText(count: number, translate: Translate): string {
  const message = count === 1 ? 'recruitment.stockOne' : 'recruitment.stock'

  return fillMessage(translate(message), count)
}

function rankName(rank: number): string {
  return RANKS[rank] ?? String(rank + 1)
}

function formOf(
  { id: unitId, name, rank = 0, built = false, cost = [] }: HallUnit,
  selectedId: number | null,
  translate: Translate,
): HallFormView {
  const shownRank = rankName(rank)
  const shownName = name ?? ''
  const form = fillMessage(translate('recruitment.form'), shownRank)
  const access = translate(
    built ? 'recruitment.unlocked' : 'recruitment.locked',
  )

  return {
    unitId,
    name: shownName,
    label: `${shownName}, ${form}, ${access}`,
    rank: shownRank,
    locked: !built,
    selected: unitId === selectedId,
    cost,
  }
}

function familyOf(
  { level, label, count = 0, variants }: RecruitmentFamily,
  selectedId: number | null,
  translate: Translate,
): HallFamilyView {
  return {
    level,
    title: label
      ? plainGameText(label)
      : fillMessage(translate('recruitment.tier'), level + 1),
    stock: stockText(count, translate),
    forms: variants.map((unit) => formOf(unit, selectedId, translate)),
  }
}

function statsOf(
  {
    attack = 0,
    defense = 0,
    damageMin = 0,
    damageMax = 0,
    health = 0,
    speed = 0,
  }: HallUnit,
  translate: Translate,
): readonly StatLine[] {
  function line(
    name: MessageKey,
    short: MessageKey,
    value: number | string,
  ): StatLine {
    return {
      name: translate(name),
      short: translate(short),
      value: String(value),
    }
  }

  return [
    line('creatureStat.attack', 'creatureStat.attackShort', attack),
    line('creatureStat.defense', 'creatureStat.defenseShort', defense),
    line(
      'creatureStat.damage',
      'creatureStat.damageShort',
      `${damageMin}–${damageMax}`,
    ),
    line('creatureStat.health', 'creatureStat.healthShort', health),
    line('creatureStat.speed', 'creatureStat.speedShort', speed),
  ]
}

function priceOf(
  { built, cost = [] }: HallUnit,
  amount: number,
  translate: Translate,
): HallPriceView {
  if (built && amount > 0) {
    return {
      heading: translate('recruitment.total'),
      label: translate('recruitment.totalCost'),
      cost,
      quantity: amount,
    }
  }

  return {
    heading: translate('recruitment.cost'),
    label: translate('recruitment.unitCost'),
    cost,
    quantity: 1,
  }
}

function hasRoomFor({ armies }: RecruitmentHallState, unitId: number): boolean {
  const slots = armies[0]?.slots ?? []

  return slots.length === 0 || slots.some((slot) => !slot || slot.id === unitId)
}

function refusalOf(
  unit: HallUnit,
  { hall, pending }: HallScreenState,
  maximum: number,
): MessageKey | null {
  const refusals: readonly (readonly [refused: boolean, reason: MessageKey])[] =
    [
      [pending, 'recruitment.waiting'],
      [!hall.turn, 'recruitment.offTurn'],
      [!unit.built, 'recruitment.noDwelling'],
      [!hasRoomFor(hall, unit.id), 'recruitment.noRoom'],
      [!unit.count, 'recruitment.soldOut'],
      [maximum === 0, 'recruitment.shortage'],
    ]

  return refusals.find(([refused]) => refused)?.[1] ?? null
}

function purchaseOf(
  unit: HallUnit,
  screen: HallScreenState,
  maximum: number,
  translate: Translate,
): HallPurchaseView {
  if (missingBuildingOf(screen.hall, unit) !== undefined) {
    return {
      label: translate('recruitment.unlock'),
      unlocks: true,
      disabled: false,
    }
  }

  const refusal = refusalOf(unit, screen, maximum)

  return {
    label: refusal
      ? translate(refusal)
      : fillMessage(translate('recruitment.recruit'), screen.amount),
    unlocks: false,
    disabled: refusal !== null,
  }
}

function offerOf(
  unit: HallUnit,
  screen: HallScreenState,
  translate: Translate,
): HallOfferView {
  const { hall, amount, typed, pending } = screen
  const maximum = recruitMaximum(unit, hall.resources)

  return {
    unitId: unit.id,
    name: unit.name ?? '',
    locked: !unit.built,
    price: priceOf(unit, amount, translate),
    stats: statsOf(unit, translate),
    quantity: {
      shown: typed ?? String(amount),
      amount,
      maximum,
      blocked: pending || maximum === 0,
    },
    purchase: purchaseOf(unit, screen, maximum, translate),
  }
}

export function recruitmentHallView(
  screen: HallScreenState,
  translate: Translate,
): RecruitmentHallView {
  const { hall, families, selectedId } = screen
  const unit = findUnit(families, selectedId)

  return {
    families: families.map((family) => familyOf(family, selectedId, translate)),
    offer: unit ? offerOf(unit, screen, translate) : null,
    canRecruitAll: hall.turn,
  }
}
