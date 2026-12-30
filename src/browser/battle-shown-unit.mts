import type { BattlePoint, BattleState, BattleUnit } from './battle-state.mjs'

export interface ShownUnit {
  readonly id?: number
  readonly stackId?: number
  readonly name?: string
  readonly count?: number
  readonly commander?: boolean
  readonly attack?: number
  readonly defense?: number
  readonly damageMin?: number
  readonly damageMax?: number
  readonly speed?: number
  readonly health?: number
  readonly currentHealth?: number
  readonly maximumHealth?: number
  readonly spellEffects?: BattleUnit['spellEffects']
}

export interface ShownUnits {
  readonly target: BattleUnit | undefined
  readonly shown: ShownUnit | undefined
  readonly details: ShownUnit | undefined
}

export interface UnitStat {
  readonly title: string
  readonly text: string
}

type SelectedPoint = BattlePoint | null | undefined

const selectionRadius = 16
const unknownValue = '—'

export const isSelectedUnit = (
  unit: BattlePoint,
  selected: SelectedPoint,
): boolean =>
  !!selected &&
  Math.hypot(unit.x - selected.x, unit.y - selected.y) < selectionRadius

function detailsOf(
  units: readonly BattleUnit[],
  shown: ShownUnit | undefined,
): BattleUnit | undefined {
  if (!shown) return undefined

  if (shown.stackId !== undefined)
    return units.find((unit) => unit.stackId === shown.stackId)

  if (shown.id === undefined) return undefined

  return units.find((unit) => unit.id === shown.id && !unit.enemy)
}

export function shownUnits(
  state: Pick<BattleState, 'activeUnit' | 'battleUnits'>,
  selected: SelectedPoint,
): ShownUnits {
  const units = state.battleUnits ?? []
  const target = units.find((unit) => isSelectedUnit(unit, selected))
  const shown = target ?? state.activeUnit

  return { target, shown, details: detailsOf(units, shown) ?? shown }
}

function healthText(unit: ShownUnit | undefined, french: boolean): string {
  const label = french ? 'PV' : 'HP'
  const current = unit?.currentHealth ?? unit?.health
  if (current)
    return `${current}/${unit?.maximumHealth ?? unit?.health ?? current} ${label}`

  return unit?.health ? `${unit.health} ${label}` : ''
}

export function unitSubtitle(
  { shown, details }: Pick<ShownUnits, 'shown' | 'details'>,
  placing: boolean,
  french: boolean,
): string {
  const health = healthText(details, french)
  if (placing || !shown) return placing ? health : ''

  return [shown.count ? `× ${shown.count}` : '', health]
    .filter(Boolean)
    .join(' · ')
}

export function unitDisplayName(
  unit: ShownUnit | undefined,
  french: boolean,
): string {
  if (!unit?.commander) return unit?.name ?? ''

  return `👑 ${unit.name || (french ? 'Commandant' : 'Commander')}`
}

export function damageText(
  { damageMin, damageMax }: Pick<ShownUnit, 'damageMin' | 'damageMax'>,
  separator: string,
): string {
  if (damageMin === undefined || damageMax === undefined) return unknownValue

  return damageMin === damageMax
    ? String(damageMin)
    : `${damageMin}${separator}${damageMax}`
}

export function unitStats(
  { shown, details }: Pick<ShownUnits, 'shown' | 'details'>,
  french: boolean,
): UnitStat[] {
  const attack = details?.attack ?? shown?.attack
  const defense = details?.defense ?? shown?.defense
  if (attack === undefined || defense === undefined) return []

  const speed = details?.speed ?? shown?.speed ?? unknownValue
  const damage = damageText(details ?? {}, '-')

  return [
    { title: french ? 'Attaque' : 'Attack', text: `⚔️ ${attack}` },
    { title: french ? 'Défense' : 'Defense', text: `🛡️ ${defense}` },
    { title: french ? 'Dégâts' : 'Damage', text: `💥 ${damage}` },
    { title: french ? 'Vitesse' : 'Speed', text: `💨 ${speed}` },
  ]
}

export function unitEffects(
  unit: ShownUnit | undefined,
  french: boolean,
): string {
  const lasting = (turns: number) =>
    turns <= 0 ? 'permanent' : `${turns} ${french ? 'tours' : 'rounds'}`

  return (unit?.spellEffects ?? [])
    .map(({ name, turns }) => `${name} · ${lasting(turns)}`)
    .join(' • ')
}
