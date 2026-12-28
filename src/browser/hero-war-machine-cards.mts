import { readMessage } from './ui/mui-runtime.mjs'
import type {
  HeroWarMachineCard,
  HeroWarMachineCardOptions,
  HeroWarMachineCards,
  HeroWarMachineService,
  HeroWarMachineStat,
} from './hero-war-machine-cards.types.mjs'
import type { EquippedArtifact, WarMachine } from './war-machine-stats.mjs'

const FIRST_MACHINE_SLOT = 13
const LAST_MACHINE_SLOT = 16
const STATS = [
  { field: 'baseHealth', message: 'machineStat.baseHealth', unit: '' },
  { field: 'healing', message: 'machineStat.healing', unit: '' },
  { field: 'damagePercent', message: 'machineStat.damagePercent', unit: '%' },
  { field: 'manaPerRound', message: 'machineStat.manaPerRound', unit: '' },
] satisfies readonly {
  field: string
  message: Parameters<typeof readMessage>[0]
  unit: string
}[]

function integerValue(value: number | null | undefined): number | undefined {
  const isWhole = typeof value === 'number' && Number.isInteger(value)

  return isWhole ? value : undefined
}

function machineIcons(
  equipped: readonly EquippedArtifact[],
): ReadonlyMap<string | undefined, number> {
  const icons = new Map<string | undefined, number>()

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

function describeStats(
  stats: WarMachine['stats'],
  language: HeroWarMachineCardOptions['language'],
  formatter: Intl.NumberFormat,
): readonly HeroWarMachineStat[] | null {
  if (!stats) {
    return null
  }

  const rows: HeroWarMachineStat[] = []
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

function describeService(machine: WarMachine): HeroWarMachineService | null {
  const artifact = integerValue(machine.artifact)
  if (artifact === undefined) {
    return null
  }

  const active = Boolean(machine.active)
  const fieldOnly = Boolean(machine.fieldOnly)

  return { artifact, active, fieldOnly }
}

export function describeHeroWarMachineCards(
  machines: readonly WarMachine[] | undefined,
  { language, canChange, equipped }: HeroWarMachineCardOptions,
): HeroWarMachineCards | undefined {
  if (machines === undefined) {
    return undefined
  }

  const locale = language === 'fr' ? 'fr-FR' : 'en-US'
  const formatter = new Intl.NumberFormat(locale)
  const icons = machineIcons(equipped)
  const cards = machines.map((machine): HeroWarMachineCard => {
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
