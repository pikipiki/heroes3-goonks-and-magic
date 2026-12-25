import { resourceDescriptors, resourceIconURL } from '../resources.mjs'
import type { AssetLocation } from '../resources.mjs'
import { escapeUI, uiText } from './primitives.mjs'

export interface ResourceCostOptions {
  readonly values: unknown
  readonly resourceTypes?: unknown
  readonly assets?: readonly AssetLocation[]
}

export interface StatEntry {
  readonly name: unknown
  readonly value: unknown
  readonly icon?: string
}

export interface RatingOptions {
  readonly value: unknown
  readonly max?: unknown
  readonly label?: string
}

export interface ChipOptions {
  readonly label: unknown
  readonly tone?: string
}

export interface CreatureStatsUnit {
  readonly attack?: number
  readonly defense?: number
  readonly damageMin?: number
  readonly damageMax?: number
  readonly health?: number
  readonly speed?: number
  readonly currentHealth?: number
  readonly remainingShots?: number
  readonly remainingRetaliations?: number
  readonly experienceRank?: unknown
  readonly inCombat?: boolean
  readonly shooter?: boolean
}

export interface CreatureStatsOptions {
  readonly fields?: readonly string[] | null
  readonly compact?: boolean
  readonly className?: string
}

export interface StatComparisonRow {
  readonly name: string
  readonly short: string
  readonly value: unknown
  readonly gain?: ChipOptions | null
  readonly progress?: {
    readonly value: unknown
    readonly buffer: unknown
    readonly label: unknown
  } | null
}

export function resourceCostMarkup({
  values,
  resourceTypes = [],
  assets = globalThis.window?.goonkAssetURLs || [],
}: ResourceCostOptions) {
  return resourceDescriptors(values, resourceTypes)
    .filter((resource) => resource.value > 0)
    .map((resource) => {
      const url = resourceIconURL(resource, assets)
      const amount =
        resource.key === 'gold'
          ? new Intl.NumberFormat('fr-FR')
              .format(resource.value)
              .replace(/[\u00a0\u202f]/g, ' ')
          : String(resource.value)

      return `<span class="creature-price ui-resource-cost">${url ? `<img src="${escapeUI(url)}" alt="${escapeUI(resource.name)}">` : escapeUI(resource.name)} <strong>${escapeUI(amount)}</strong></span>`
    })
    .join('')
}

export function statGridMarkup(
  stats: readonly StatEntry[],
  {
    label = uiText('Characteristics', 'Caractéristiques'),
  }: { readonly label?: string } = {},
) {
  return `<dl class="ui-stat-grid" aria-label="${escapeUI(label)}">${stats.map(({ name, value, icon = '' }) => `<div><dt>${icon ? `<span aria-hidden="true">${icon}</span> ` : ''}${escapeUI(name)}</dt><dd>${escapeUI(value)}</dd></div>`).join('')}</dl>`
}

export function ratingMarkup({ value, max = 5, label = '' }: RatingOptions) {
  return `<span data-ui-rating data-value="${escapeUI(value)}" data-max="${escapeUI(max)}" aria-label="${escapeUI(label || `${value}/${max}`)}"></span>`
}

export function chipMarkup({ label, tone = '' }: ChipOptions) {
  return `<span data-ui-chip${tone ? ` data-ui-tone="${escapeUI(tone)}"` : ''}>${escapeUI(label)}</span>`
}

const compactStatLabel = (label: string, short: string) =>
  `<span class="ui-stat-full">${escapeUI(label)}</span><abbr class="ui-stat-short" title="${escapeUI(label)}">${escapeUI(short)}</abbr>`

export function creatureStatsMarkup(
  unit: CreatureStatsUnit,
  { fields = null, compact = false, className = '' }: CreatureStatsOptions = {},
) {
  const rows: (readonly [
    key: string,
    name: string,
    short: string | null,
    value: unknown,
  ])[] = [
    [
      'attack',
      uiText('Attack', 'Attaque'),
      uiText('ATK', 'ATQ'),
      unit.attack ?? 0,
    ],
    [
      'defense',
      uiText('Defense', 'Défense'),
      uiText('DEF', 'DÉF'),
      unit.defense ?? 0,
    ],
    [
      'damage',
      uiText('Damage', 'Dégâts'),
      uiText('DMG', 'DGT'),
      `${unit.damageMin ?? 0}–${unit.damageMax ?? 0}`,
    ],
    [
      'health',
      uiText('Health', 'Points de vie'),
      uiText('HP', 'PV'),
      unit.health ?? 0,
    ],
    [
      'speed',
      uiText('Speed', 'Vitesse'),
      uiText('SPD', 'VIT'),
      unit.speed ?? 0,
    ],
  ]
  if (Number.isInteger(unit.experienceRank)) {
    rows.push([
      'experienceRank',
      uiText('Rank', 'Rang'),
      null,
      unit.experienceRank,
    ])
  }

  if (unit.inCombat) {
    rows.push([
      'currentHealth',
      uiText('Current HP', 'PV actuels'),
      uiText('HP now', 'PV act.'),
      `${unit.currentHealth ?? unit.health}/${unit.health}`,
    ])
    if (unit.shooter) {
      rows.push([
        'remainingShots',
        uiText('Shots left', 'Tirs restants'),
        uiText('Shots', 'TIRS'),
        unit.remainingShots ?? 0,
      ])
    }

    rows.push([
      'remainingRetaliations',
      uiText('Retaliations', 'Ripostes'),
      uiText('RET', 'RIP'),
      unit.remainingRetaliations ?? 0,
    ])
  }

  return `<dl class="creature-stats ${escapeUI(className)}" data-ui-creature-stats ${compact ? 'data-compact="true"' : ''}>${rows
    .filter(([key]) => !fields || fields.includes(key))
    .map(
      ([, name, short, value]) =>
        `<div><dt>${short ? compactStatLabel(name, short) : escapeUI(name)}</dt><dd>${escapeUI(value)}</dd></div>`,
    )
    .join('')}</dl>`
}

export function statComparisonMarkup({
  rows,
  label = uiText('Comparison', 'Comparaison'),
}: {
  readonly rows: readonly StatComparisonRow[]
  readonly label?: string
}) {
  const rowMarkup = ({
    name,
    short,
    value,
    gain,
    progress,
  }: StatComparisonRow) =>
    `<div><dt>${compactStatLabel(name, short)}</dt><dd>${escapeUI(value)}${gain ? chipMarkup(gain) : ''}</dd>${progress ? `<progress class="ui-stat-compare__gauge" value="${escapeUI(progress.value)}" data-buffer="${escapeUI(progress.buffer)}" max="100" aria-label="${escapeUI(progress.label)}"></progress>` : ''}</div>`

  return `<dl class="creature-stats ui-stat-compare" data-ui-creature-stats data-compact="true" aria-label="${escapeUI(label)}">${rows.map(rowMarkup).join('')}</dl>`
}
