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

export function warMachinesMarkup(machines) {
  const isFrench = getLanguage() === 'fr'
  if (machines.length === 0)
    return `<p>${isFrench ? 'Aucune machine équipée.' : 'No equipped war machines.'}</p>`

  return machines
    .map(
      ({ name, level, stats }) =>
        `<section class="hero-specialty"><div><h3>${escapeUI(name)} · ${isFrench ? 'Niveau' : 'Level'} ${escapeUI(level)}</h3>${warMachineStatsMarkup(stats)}</div></section>`,
    )
    .join('')
}
