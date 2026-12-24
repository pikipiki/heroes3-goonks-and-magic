import { plainGameText } from './game-text.mjs'
import type { FortFamily, FortUnit } from './recruitment-stock.mjs'
import { buttonMarkup, escapeUI } from './ui/material-components.mjs'

const rankNames = ['I', 'II', 'III', 'IV', 'V', 'VI']
const shortStatNames: Readonly<Record<string, string>> = {
  Attack: 'ATK',
  Defense: 'DEF',
  Damage: 'DMG',
  Health: 'HP',
  Speed: 'SPD',
  Attaque: 'ATQ',
  Défense: 'DÉF',
  Dégâts: 'DGT',
  'Points de vie': 'PV',
  Vitesse: 'VIT',
}
const fullStats = /<span class="ui-stat-full">[^<]*<\/span>/g
const statTerms = new RegExp(
  `<dt>(${Object.keys(shortStatNames).join('|')})</dt>`,
  'g',
)

const rankName = (rank = NaN) => rankNames[rank] || String(rank + 1)

export function headerMarkup(title: string, recruitLabel: string): string {
  const recruit = buttonMarkup({
    label: recruitLabel,
    attributes: 'data-recruit-all',
    variant: 'filled',
  })
  const close = buttonMarkup({
    label: '← Back',
    attributes: 'data-presentation-close aria-label="Back to previous screen"',
    variant: 'filled',
  })
  return `<header class="creature-view-head"><h2>${escapeUI(title)}</h2>${recruit}${close}</header>`
}

function formMarkup(unit: FortUnit, prices: (unit: FortUnit) => string) {
  const name = escapeUI(unit.name)
  const rank = rankName(unit.rank)
  const information = unit.built
    ? `<span class="hall-form-price">${prices(unit)}</span>`
    : '<span class="hall-lock-mark"><span aria-hidden="true">🔒</span> Locked</span>'
  return `<button class="hall-form" data-family-select="${unit.id}" ${unit.built ? '' : 'data-locked'} aria-pressed="false" aria-label="${name}, form ${rank}${unit.built ? ', unlocked' : ', locked'}"><span class="hall-rank" aria-hidden="true">${rank}</span><span class="hall-art"><canvas data-hall-icon="${unit.id}" aria-hidden="true"></canvas></span><span class="hall-form-name">${name}</span><span class="hall-quick-info">${information}</span></button>`
}

export function layoutMarkup(
  families: readonly FortFamily[],
  prices: (unit: FortUnit) => string,
): string {
  const sections = families.map(({ label, level, variants }) => {
    const title = label ? escapeUI(plainGameText(label)) : `Tier ${level + 1}`
    const forms = variants.map((unit) => formMarkup(unit, prices))
    return `<section class="hall-family"><div class="hall-family-label"><h3>${title}</h3><span data-family-stock="${level}"></span></div><div class="hall-forms" style="--forms:${variants.length}">${forms.join('')}</div></section>`
  })
  return `<div class="hall-families" aria-label="Creature evolution families">${sections.join('')}</div><section class="hall-detail" aria-label="Selected creature recruitment"></section>`
}

const shortStats = (markup: string) =>
  markup
    .replace(fullStats, '')
    .replace(
      statTerms,
      (_term, name: string) =>
        `<dt aria-label="${name}">${shortStatNames[name]}</dt>`,
    )

export function detailMarkup(unit: FortUnit, stats: string): string {
  const name = escapeUI(unit.name)
  return `<div class="hall-feature"><div><div class="hall-feature-title"><h3 title="${name}">${name}</h3><span class="hall-unit-price"></span></div>${shortStats(stats)}</div></div><div class="hall-quantity"><button data-hall-less aria-label="Decrease quantity">−</button><label class="hall-number"><input type="number" min="0" inputmode="numeric" aria-label="Recruit quantity"></label><button data-hall-more aria-label="Increase quantity">+</button><button data-hall-max>Max</button></div><div class="hall-actions"><button data-type-info="${unit.id}">Details</button></div>`
}
