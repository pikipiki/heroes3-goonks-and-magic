import { readMessage } from './ui/mui-runtime.mjs'
const FIRST_MACHINE_SLOT = 13
const LAST_MACHINE_SLOT = 16
const STATS = [
  { field: 'baseHealth', message: 'machineStat.baseHealth', unit: '' },
  { field: 'healing', message: 'machineStat.healing', unit: '' },
  { field: 'damagePercent', message: 'machineStat.damagePercent', unit: '%' },
  { field: 'manaPerRound', message: 'machineStat.manaPerRound', unit: '' },
]
function integerValue(value) {
  const isWhole = typeof value === 'number' && Number.isInteger(value)
  return isWhole ? value : undefined
}
function machineIcons(equipped) {
  const icons = new Map()
  for (const { slot, icon, name } of equipped) {
    const isMachineSlot =
      slot >= FIRST_MACHINE_SLOT && slot <= LAST_MACHINE_SLOT
    const picture = integerValue(icon)
    if (isMachineSlot && picture !== undefined) {
      icons.set(name, picture)
    }
  }
  return icons
}
function describeStats(stats, language, formatter) {
  if (!stats) {
    return null
  }
  const rows = []
  for (const { field, message, unit } of STATS) {
    const amount = integerValue(stats[field])
    if (amount !== undefined) {
      const name = readMessage(message, language)
      const value = formatter.format(amount) + unit
      rows.push({ name, value })
    }
  }
  return rows
}
function describeService(machine) {
  const artifact = integerValue(machine.artifact)
  if (artifact === undefined) {
    return null
  }
  const active = Boolean(machine.active)
  const fieldOnly = Boolean(machine.fieldOnly)
  return { artifact, active, fieldOnly }
}
export function describeHeroWarMachineCards(
  machines,
  { language, canChange, equipped },
) {
  if (machines === undefined) {
    return undefined
  }
  const locale = language === 'fr' ? 'fr-FR' : 'en-US'
  const formatter = new Intl.NumberFormat(locale)
  const icons = machineIcons(equipped)
  const cards = machines.map((machine) => {
    const { name } = machine
    const icon = icons.get(name)
    const level = integerValue(machine.level)
    const count = integerValue(machine.count)
    const stats = describeStats(machine.stats, language, formatter)
    const service = describeService(machine)
    const discard = integerValue(machine.discard)
    return { name, icon, level, count, stats, service, discard }
  })
  return { canChange, cards }
}
