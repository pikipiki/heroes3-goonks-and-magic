import { getLanguage } from './locale-state.mjs'
import { escapeUI, statGridMarkup } from './ui/components.mjs'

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

export function warMachineStatsMarkup(current, next) {
  if (!current) return ''

  const isFrench = getLanguage() === 'fr'
  const labels = isFrench ? french : english
  const number = new Intl.NumberFormat(isFrench ? 'fr-FR' : 'en-US')
  const stats = Object.entries(labels)
    .filter(([key]) => Number.isInteger(current[key]))
    .map(([key, name]) => {
      const suffix = key === 'damagePercent' ? '%' : ''
      const before = number.format(current[key]) + suffix
      const value = next
        ? `${before} → ${number.format(next[key])}${suffix}`
        : before
      return { name, value }
    })
  return statGridMarkup(stats, {
    label: next
      ? isFrench
        ? 'Niveau actuel et niveau suivant'
        : 'Current and next levels'
      : isFrench
        ? 'Statistiques de la machine'
        : 'War machine stats',
  })
}

function participationMarkup(machine, isFrench, canChange) {
  const { active, artifact, fieldOnly, name } = machine
  const status = active
    ? isFrench
      ? 'En service'
      : 'In service'
    : isFrench
      ? 'Gardée en réserve'
      : 'Held in reserve'
  const action = active
    ? isFrench
      ? 'Garder en réserve'
      : 'Hold in reserve'
    : isFrench
      ? 'Remettre en service'
      : 'Return to service'
  const note = fieldOnly
    ? isFrench
      ? 'Ce réglage concerne les combats hors siège.'
      : 'This setting applies to field battles.'
    : ''
  return `<p>${status}</p>${note ? `<p>${note}</p>` : ''}<button type="button" data-war-machine="${artifact}" data-war-machine-active="${active ? 0 : 1}" aria-label="${escapeUI(`${action} · ${name}`)}" ${canChange ? '' : 'disabled'}>${action}</button>`
}

export function warMachinesMarkup(machines, canChange = false) {
  const isFrench = getLanguage() === 'fr'
  if (machines.length === 0)
    return `<p>${isFrench ? 'Aucune machine équipée.' : 'No equipped war machines.'}</p>`

  return machines
    .map((machine) => {
      const { name, level, stats, count } = machine
      const title = Number.isInteger(level)
        ? `${escapeUI(name)} · ${isFrench ? 'Niveau' : 'Level'} ${level}`
        : escapeUI(name)
      const control = Number.isInteger(machine.artifact)
        ? participationMarkup(machine, isFrench, canChange)
        : ''
      const quantity = Number.isInteger(count)
        ? `<p>${isFrench ? 'Quantité' : 'Quantity'} · ${count}</p>`
        : ''
      return `<section class="hero-specialty"><div><h3>${title}</h3>${quantity}${warMachineStatsMarkup(stats)}${control}</div></section>`
    })
    .join('')
}
