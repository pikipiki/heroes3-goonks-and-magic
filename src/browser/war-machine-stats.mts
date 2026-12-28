import { describeHeroWarMachineCards } from './hero-war-machine-cards.mjs'
import { getLanguage } from './locale-state.mjs'
import { buttonMarkup, escapeUI, statGridMarkup } from './ui/components.mjs'

import type { HeroWarMachineService } from './hero-war-machine-cards.types.mjs'

type MachineStats = Readonly<Record<string, number | null | undefined>>

export interface WarMachine {
  readonly name: string
  readonly level?: number | null
  readonly count?: number | null
  readonly stats?: MachineStats | null
  readonly artifact?: number | null
  readonly discard?: number | null
  readonly active?: boolean
  readonly fieldOnly?: boolean
}

export interface EquippedArtifact {
  readonly name?: string
  readonly slot: number
  readonly icon?: number | null
}

export interface WarMachineOptions {
  readonly canChange?: unknown
  readonly equipped?: readonly EquippedArtifact[]
}

const activeWords = (isFrench: boolean) =>
  isFrench
    ? { action: 'Garder en réserve', status: 'En service' }
    : { action: 'Hold in reserve', status: 'In service' }

const reserveWords = (isFrench: boolean) =>
  isFrench
    ? { action: 'Remettre en service', status: 'Gardée en réserve' }
    : { action: 'Return to service', status: 'Held in reserve' }

function participationMarkup(
  name: string,
  { active, artifact, fieldOnly }: HeroWarMachineService,
  isFrench: boolean,
  canChange: boolean,
): string {
  const { action, status } = active
    ? activeWords(isFrench)
    : reserveWords(isFrench)
  const fieldNote = isFrench
    ? 'Ce réglage concerne les combats hors siège.'
    : 'This setting applies to field battles.'
  const note = fieldOnly ? fieldNote : ''
  const attributes = `data-war-machine="${artifact}" data-war-machine-active="${active ? 0 : 1}" aria-label="${escapeUI(`${action} · ${name}`)}"`

  return `<div class="war-machine-card__service">
    <div class="war-machine-card__status">
      <p>${status}</p>
      ${note ? `<p class="war-machine-card__note">${note}</p>` : ''}
    </div>
    ${buttonMarkup({ label: action, attributes, disabled: !canChange })}
  </div>`
}

export function warMachinesMarkup(
  machines: readonly WarMachine[] | undefined,
  { canChange = false, equipped = [] }: WarMachineOptions = {},
): string {
  const language = getLanguage()
  const isFrench = language === 'fr'
  const projection = describeHeroWarMachineCards(machines, {
    language,
    equipped,
    canChange: Boolean(canChange),
  })
  if (!projection) {
    return ''
  }

  const { cards, canChange: controlsEnabled } = projection
  if (cards.length === 0) {
    return `<p>${isFrench ? 'Aucune machine équipée.' : 'No equipped war machines.'}</p>`
  }

  const statistics = isFrench
    ? 'Statistiques de la machine'
    : 'War machine stats'

  return cards
    .map(({ name, level, stats, count, icon, service, discard }) => {
      const levelLabel =
        level !== undefined
          ? `<span class="war-machine-card__level">${isFrench ? 'Niveau' : 'Level'} ${level}</span>`
          : ''
      const control = service
        ? participationMarkup(name, service, isFrench, controlsEnabled)
        : ''
      const destroy =
        discard !== undefined
          ? buttonMarkup({
              label: isFrench ? 'Détruire la machine' : 'Destroy war machine',
              attributes: `data-war-machine="${discard}" data-war-machine-active="2"`,
              disabled: !controlsEnabled,
            })
          : ''
      const quantity =
        count !== undefined
          ? `<p class="war-machine-card__quantity">${isFrench ? 'Quantité' : 'Quantity'} · ${count}</p>`
          : ''

      return `<section class="hero-specialty war-machine-card">
        <header class="war-machine-card__header">
          ${icon !== undefined ? `<canvas class="war-machine-card__image" width="64" height="64" data-artifact-icon="${icon}" aria-hidden="true"></canvas>` : ''}
          <div class="war-machine-card__identity">
            <h3 class="ui-card-title">${escapeUI(name)}${levelLabel}</h3>
            ${quantity}
          </div>
        </header>
        ${stats ? statGridMarkup(stats, { label: statistics }) : ''}
        ${control}
        ${destroy}
      </section>`
    })
    .join('')
}
