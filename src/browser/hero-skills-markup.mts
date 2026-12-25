import { translated } from './hero-sheet-data.mjs'
import type {
  CampaignEffect,
  HeroSheet,
  HeroSkill,
  HeroSpecialty,
  SourceProgression,
} from './hero-sheet-data.mjs'
import { buttonMarkup, escapeUI } from './ui/material-components.mjs'

const goldEffect = 4
const movementEffect = 65

export const heroIcon = (index: number | undefined): string =>
  Number.isInteger(index)
    ? `<canvas class="hero-icon" width="48" height="48" data-hero-icon="${index}" aria-hidden="true"></canvas>`
    : ''

const description = (text: string | undefined) =>
  escapeUI(text?.replace(/[{}]/g, ''))

function progressionMarkup({
  attackDefense,
  damage,
  family,
  healthPercent,
  warMachines,
}: SourceProgression) {
  const context = translated(
    'TUM bonus during combat only',
    'Bonus TUM en combat uniquement',
  )
  const target = warMachines
    ? translated('Ballista, tent and cart', 'Baliste, tente et chariot')
    : escapeUI(family)
  const defense = warMachines
    ? translated('DEF (ATK for ballista)', 'DEF (ATK pour la baliste)')
    : 'ATK/DEF'
  const damages = warMachines
    ? translated('ballista damage', 'dégâts de baliste')
    : translated('damage', 'dégâts')

  return `<p class="hero-source-specialty">${context} · ${target} : +${attackDefense} ${defense} · +${damage} ${damages} · +${healthPercent}% ${translated('HP', 'PV')}</p>`
}

function specialtyMarkup(specialty: HeroSpecialty | null | undefined) {
  if (!specialty?.name) return ''

  const { icon, name, sourceProgression } = specialty

  return `<section class="hero-specialty">
   ${heroIcon(icon)}<div><h3>Specialty</h3><strong>${escapeUI(name)}</strong><p>${description(specialty.description)}</p>${sourceProgression ? progressionMarkup(sourceProgression) : ''}</div>
  </section>`
}

const isList = (value: unknown): value is readonly unknown[] =>
  Array.isArray(value)

const isCampaignEffect = ({ delta, kind, remainingDays }: CampaignEffect) =>
  [goldEffect, movementEffect].includes(kind) &&
  Number.isInteger(delta) &&
  Number.isInteger(remainingDays)

function signedAmount(delta: number) {
  const amount = Math.abs(delta)
  if (delta > 0) return `+${amount}`

  return delta < 0 ? `−${amount}` : `${amount}`
}

function durationText({ permanent, remainingDays }: CampaignEffect) {
  if (permanent) return 'Permanent'

  if (remainingDays === 0) return translated('Last day', 'Dernier jour')

  const unit =
    remainingDays === 1
      ? translated('day remaining', 'jour restant')
      : translated('days remaining', 'jours restants')

  return `${remainingDays} ${unit}`
}

function campaignMarkup({ campaignEffects }: HeroSheet) {
  const effects = isList(campaignEffects)
    ? campaignEffects.filter(isCampaignEffect)
    : []
  if (!effects.length) return ''

  const items = effects.map((effect) => {
    const label =
      effect.kind === goldEffect
        ? translated('Gold', 'Or')
        : translated('Movement', 'Déplacement')

    return `<li>${label} : ${signedAmount(effect.delta)} ${translated('per day', 'par jour')} · ${durationText(effect)}</li>`
  })

  return `<section class="hero-specialty"><div><h3>${translated('Campaign effects', 'Effets de campagne')}</h3><ul class="hero-campaign-effects">${items.join('')}</ul></div></section>`
}

function combatMarkup({ luck, morale }: HeroSheet) {
  const stats = Object.entries({ Morale: morale, Luck: luck }).flatMap(
    ([name, stat]) =>
      stat
        ? [
            `<div>
   <dt>${name}</dt><dd>${heroIcon(stat.icon)}${stat.value}</dd>
  </div>`,
          ]
        : [],
  )

  return stats.length
    ? `<dl class="hero-combat-stats">${stats.join('')}</dl>`
    : ''
}

function skillMarkup(skill: HeroSkill, turn: boolean | undefined) {
  const orders = skill.espionage
    ? buttonMarkup({
        label: translated('Give spy orders', 'Donner des ordres à l’espion'),
        attributes: `data-hero-espionage${turn ? '' : ' disabled'}`,
      })
    : ''

  return `<li>
    ${heroIcon(skill.icon)}<div><h4>${escapeUI(skill.name)} <span>${escapeUI(skill.mastery)}</span></h4><p>${description(skill.description)}</p>${orders}</div>
   </li>`
}

export function skillsMarkup(
  hero: HeroSheet,
  turn: boolean | undefined,
): string {
  const { caveEffects, skills, specialty } = hero
  const cave = caveEffects
    ? `<section class="hero-specialty"><div><h3>Grotte mystérieuse</h3><p>${description(caveEffects)}</p></div></section>`
    : ''
  const learned = skills?.length
    ? `<ul>${skills.map((skill) => skillMarkup(skill, turn)).join('')}</ul>`
    : '<p>No secondary skills learned.</p>'

  return `${specialtyMarkup(specialty)}${campaignMarkup(hero)}${cave}${combatMarkup(hero)}<section class="hero-secondary">
   <h3>Secondary skills</h3>${learned}
  </section>`
}
