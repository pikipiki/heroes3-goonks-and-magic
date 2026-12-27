import { getLanguage } from '../locale-state.mjs'
import { resourcePrices } from '../resource-prices.mjs'
import { readMessage } from './mui-runtime.mjs'
import { escapeUI, uiText } from './primitives.mjs'
export function resourceCostMarkup({
  values,
  resourceTypes = [],
  assets = globalThis.window?.goonkAssetURLs || [],
}) {
  return resourcePrices({ values, resourceTypes, assets })
    .map(
      ({ name, picture, amount }) =>
        `<span class="creature-price ui-resource-cost">${picture ? `<img src="${escapeUI(picture)}" alt="${escapeUI(name)}">` : escapeUI(name)} <strong>${escapeUI(amount)}</strong></span>`,
    )
    .join('')
}
export function statGridMarkup(
  stats,
  { label = uiText('Characteristics', 'Caractéristiques') } = {},
) {
  return `<dl class="ui-stat-grid" aria-label="${escapeUI(label)}">${stats.map(({ name, value, icon = '' }) => `<div><dt>${icon ? `<span aria-hidden="true">${icon}</span> ` : ''}${escapeUI(name)}</dt><dd>${escapeUI(value)}</dd></div>`).join('')}</dl>`
}
export function ratingMarkup({ value, max = 5, label = '' }) {
  return `<span data-ui-rating data-value="${escapeUI(value)}" data-max="${escapeUI(max)}" aria-label="${escapeUI(label || `${value}/${max}`)}"></span>`
}
export function createChipSource(label) {
  const chip = document.createElement('span')
  chip.setAttribute('data-ui-chip', '')
  chip.textContent = label
  return chip
}
export function chipMarkup({ label, tone = '' }) {
  return `<span data-ui-chip${tone ? ` data-ui-tone="${escapeUI(tone)}"` : ''}>${escapeUI(label)}</span>`
}
const compactStatLabel = (label, short) =>
  `<span class="ui-stat-full">${escapeUI(label)}</span><abbr class="ui-stat-short" title="${escapeUI(label)}">${escapeUI(short)}</abbr>`
export function creatureStatRows(unit) {
  const language = getLanguage()
  const rows = [
    [
      'attack',
      readMessage('creatureStat.attack', language),
      readMessage('creatureStat.attackShort', language),
      unit.attack ?? 0,
    ],
    [
      'defense',
      readMessage('creatureStat.defense', language),
      readMessage('creatureStat.defenseShort', language),
      unit.defense ?? 0,
    ],
    [
      'damage',
      readMessage('creatureStat.damage', language),
      readMessage('creatureStat.damageShort', language),
      `${unit.damageMin ?? 0}–${unit.damageMax ?? 0}`,
    ],
    [
      'health',
      readMessage('creatureStat.health', language),
      readMessage('creatureStat.healthShort', language),
      unit.health ?? 0,
    ],
    [
      'speed',
      readMessage('creatureStat.speed', language),
      readMessage('creatureStat.speedShort', language),
      unit.speed ?? 0,
    ],
  ]
  if (Number.isInteger(unit.experienceRank)) {
    rows.push([
      'experienceRank',
      readMessage('creatureStat.rank', language),
      null,
      unit.experienceRank,
    ])
  }
  if (unit.inCombat) {
    rows.push([
      'currentHealth',
      readMessage('creatureStat.currentHealth', language),
      readMessage('creatureStat.currentHealthShort', language),
      `${unit.currentHealth ?? unit.health}/${unit.health}`,
    ])
    if (unit.shooter) {
      rows.push([
        'remainingShots',
        readMessage('creatureStat.shotsLeft', language),
        readMessage('creatureStat.shotsLeftShort', language),
        unit.remainingShots ?? 0,
      ])
    }
    rows.push([
      'remainingRetaliations',
      readMessage('creatureStat.retaliations', language),
      readMessage('creatureStat.retaliationsShort', language),
      unit.remainingRetaliations ?? 0,
    ])
  }
  return rows
}
export function creatureStatDisplayRows(unit, fields) {
  const rows = creatureStatRows(unit)
  const selected = fields
    ? rows.filter(([statKey]) => fields.includes(statKey))
    : rows
  const display = selected.map(([statKey, name, short, value]) => {
    const text = String(value)
    return { key: statKey, name, short, value: text }
  })
  return display
}
function creatureStatSource([, name, short, value]) {
  const cell = document.createElement('div')
  const label = document.createElement('dt')
  const amount = document.createElement('dd')
  amount.textContent = String(value)
  if (short) {
    const full = document.createElement('span')
    full.className = 'ui-stat-full'
    full.textContent = name
    const abbreviation = document.createElement('abbr')
    abbreviation.className = 'ui-stat-short'
    abbreviation.title = name
    abbreviation.textContent = short
    label.append(full, abbreviation)
  } else {
    label.textContent = name
  }
  cell.append(label, amount)
  return cell
}
export function compactCreatureStatsSource(unit) {
  const list = document.createElement('dl')
  list.className = 'creature-stats '
  list.setAttribute('data-ui-creature-stats', '')
  list.dataset['compact'] = 'true'
  const rows = creatureStatRows(unit)
  list.append(...rows.map(creatureStatSource))
  return list
}
export function creatureStatsMarkup(
  unit,
  { fields = null, compact = false, className = '' } = {},
) {
  const rows = creatureStatRows(unit)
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
}) {
  const rowMarkup = ({ name, short, value, gain, progress }) =>
    `<div><dt>${compactStatLabel(name, short)}</dt><dd>${escapeUI(value)}${gain ? chipMarkup(gain) : ''}</dd>${progress ? `<progress class="ui-stat-compare__gauge" value="${escapeUI(progress.value)}" data-buffer="${escapeUI(progress.buffer)}" max="100" aria-label="${escapeUI(progress.label)}"></progress>` : ''}</div>`
  return `<dl class="creature-stats ui-stat-compare" data-ui-creature-stats data-compact="true" aria-label="${escapeUI(label)}">${rows.map(rowMarkup).join('')}</dl>`
}
