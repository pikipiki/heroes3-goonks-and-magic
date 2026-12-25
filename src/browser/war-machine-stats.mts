import { getLanguage } from './locale-state.mjs'
import { buttonMarkup, escapeUI, statGridMarkup } from './ui/components.mjs'

export type MachineStats = Readonly<Record<string, number | null | undefined>>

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

const english = {
  baseHealth: 'Base HP',
  healing: 'Healing per action',
  damagePercent: 'Shot damage',
  manaPerRound: 'Mana per round',
}
const french = {
  baseHealth: 'PV de base',
  healing: 'Soins par action',
  damagePercent: 'Dégâts du tir',
  manaPerRound: 'Mana par round',
}

export function warMachineStatsMarkup(
  current?: MachineStats | null,
  next?: MachineStats | null,
): string {
  if (!current) return ''

  const isFrench = getLanguage() === 'fr'
  const labels = isFrench ? french : english
  const number = new Intl.NumberFormat(isFrench ? 'fr-FR' : 'en-US')
  const stats = Object.entries(labels)
    .filter(([key]) => Number.isInteger(current[key]))
    .map(([key, name]) => {
      const suffix = key === 'damagePercent' ? '%' : ''
      const before = number.format(Number(current[key])) + suffix
      const value = next
        ? `${before} → ${number.format(Number(next[key]))}${suffix}`
        : before

      return { name, value }
    })
  const levels = isFrench
    ? 'Niveau actuel et niveau suivant'
    : 'Current and next levels'
  const statistics = isFrench
    ? 'Statistiques de la machine'
    : 'War machine stats'

  return statGridMarkup(stats, { label: next ? levels : statistics })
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
  machine: WarMachine,
  isFrench: boolean,
  canChange: unknown,
): string {
  const { active, artifact, fieldOnly, name } = machine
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
  machines: readonly WarMachine[],
  { canChange = false, equipped = [] }: WarMachineOptions = {},
): string {
  const isFrench = getLanguage() === 'fr'
  if (machines.length === 0)
    return `<p>${isFrench ? 'Aucune machine équipée.' : 'No equipped war machines.'}</p>`

  const icons = new Map(
    equipped
      .filter(
        ({ slot, icon }) => slot >= 13 && slot <= 16 && Number.isInteger(icon),
      )
      .map(({ name, icon }): [string | undefined, unknown] => [name, icon]),
  )

  return machines
    .map((machine) => {
      const { name, level, stats, count } = machine
      const icon = icons.get(name)
      const levelLabel = Number.isInteger(level)
        ? `<span class="war-machine-card__level">${isFrench ? 'Niveau' : 'Level'} ${level}</span>`
        : ''
      const control = Number.isInteger(machine.artifact)
        ? participationMarkup(machine, isFrench, canChange)
        : ''
      const discard = Number.isInteger(machine.discard)
        ? buttonMarkup({
            label: isFrench ? 'Détruire la machine' : 'Destroy war machine',
            attributes: `data-war-machine="${machine.discard}" data-war-machine-active="2"`,
            disabled: !canChange,
          })
        : ''
      const quantity = Number.isInteger(count)
        ? `<p class="war-machine-card__quantity">${isFrench ? 'Quantité' : 'Quantity'} · ${count}</p>`
        : ''

      return `<section class="hero-specialty war-machine-card">
        <header class="war-machine-card__header">
          ${Number.isInteger(icon) ? `<canvas class="war-machine-card__image" width="64" height="64" data-artifact-icon="${icon}" aria-hidden="true"></canvas>` : ''}
          <div class="war-machine-card__identity">
            <h3 class="ui-card-title">${escapeUI(name)}${levelLabel}</h3>
            ${quantity}
          </div>
        </header>
        ${warMachineStatsMarkup(stats)}
        ${control}
        ${discard}
      </section>`
    })
    .join('')
}
