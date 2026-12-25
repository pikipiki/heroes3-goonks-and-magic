import { plainGameText } from './game-text.mjs'
import { getLanguage } from './locale-state.mjs'
import type { HallUnit, RecruitmentFamily } from './recruitment-stock.mjs'
import { escapeUI } from './ui/primitives.mjs'

export type PriceMarkup = (
  unit: HallUnit,
  amount: number,
  resourceTypes: unknown,
) => string

const rankNames = ['I', 'II', 'III', 'IV', 'V', 'VI']
const statNames = new Map([
  ['Attack', 'ATK'],
  ['Defense', 'DEF'],
  ['Damage', 'DMG'],
  ['Health', 'HP'],
  ['Speed', 'SPD'],
  ['Attaque', 'ATQ'],
  ['Défense', 'DÉF'],
  ['Dégâts', 'DGT'],
  ['Points de vie', 'PV'],
  ['Vitesse', 'VIT'],
])
const statTitle = new RegExp(
  `<dt>(${[...statNames.keys()].join('|')})</dt>`,
  'g',
)

const rankName = (rank: number | undefined) =>
  rankNames[rank ?? -1] || String(Number(rank) + 1)

const shortStats = (markup: string) =>
  markup
    .replace(/<span class="ui-stat-full">[^<]*<\/span>/g, '')
    .replace(
      statTitle,
      (_title, name: string) =>
        `<dt aria-label="${name}">${statNames.get(name)}</dt>`,
    )

function formMarkup(
  unit: HallUnit,
  prices: PriceMarkup,
  resourceTypes: unknown,
): string {
  const { id: unitId, built } = unit
  const name = escapeUI(unit.name)
  const rank = rankName(unit.rank)
  const info = built
    ? `<span class="hall-form-price">${prices(unit, 1, resourceTypes)}</span>`
    : '<span class="hall-lock-mark"><span aria-hidden="true">🔒</span> Locked</span>'

  return `<button class="hall-form" data-family-select="${unitId}" ${built ? '' : 'data-locked'} aria-pressed="false" aria-label="${name}, form ${rank}${built ? ', unlocked' : ', locked'}"><span class="hall-rank" aria-hidden="true">${rank}</span><span class="hall-art"><canvas data-hall-icon="${unitId}" aria-hidden="true"></canvas></span><span class="hall-form-name">${name}</span><span class="hall-quick-info">${info}</span></button>`
}

export function hallMarkup(
  families: readonly RecruitmentFamily[],
  prices: PriceMarkup,
  resourceTypes: unknown,
): string {
  const sections = families.map(({ level, label, variants }) => {
    const title = label ? escapeUI(plainGameText(label)) : `Tier ${level + 1}`
    const forms = variants.map((unit) =>
      formMarkup(unit, prices, resourceTypes),
    )

    return `<section class="hall-family"><div class="hall-family-label"><h3>${title}</h3><span data-family-stock="${level}"></span></div><div class="hall-forms" style="--forms:${variants.length}">${forms.join('')}</div></section>`
  })

  return `<div class="hall-families" aria-label="Creature evolution families">${sections.join('')}</div><section class="hall-detail" aria-label="Selected creature recruitment"></section>`
}

export function detailMarkup(unit: HallUnit, stats: string): string {
  const name = escapeUI(unit.name)

  return `<div class="hall-feature"><div><div class="hall-feature-title"><h3 title="${name}">${name}</h3><span class="hall-unit-price"></span></div>${shortStats(stats)}</div></div><div class="hall-quantity"><button data-hall-less aria-label="Decrease quantity">−</button><label class="hall-number"><input type="number" min="0" inputmode="numeric" aria-label="Recruit quantity"></label><button data-hall-more aria-label="Increase quantity">+</button><button data-hall-max>Max</button></div><div class="hall-actions"><button data-type-info="${unit.id}">Details</button></div>`
}

export function stockText(count: number | undefined): string {
  if (getLanguage() !== 'fr') return `${count} available`

  return `${count}${count === 1 ? ' disponible' : ' disponibles'}`
}
