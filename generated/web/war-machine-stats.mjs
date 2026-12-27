import { getLanguage } from './locale-state.mjs'
import { createTonalButtonSource } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
const MACHINE_ICON_FIRST_SLOT = 13
const MACHINE_ICON_LAST_SLOT = 16
const MACHINE_ICON_EDGE = 64
const MACHINE_DISCARD_COMMAND = '2'
const STAT_LABELS = [
  ['baseHealth', 'warMachine.baseHealth'],
  ['healing', 'warMachine.healing'],
  ['damagePercent', 'warMachine.damagePercent'],
  ['manaPerRound', 'warMachine.manaPerRound'],
]
function machineText(key) {
  return readMessage(key, getLanguage())
}
function statsSource(stats) {
  const language = getLanguage()
  const number = new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US')
  const grid = document.createElement('dl')
  grid.className = 'ui-stat-grid'
  grid.setAttribute('aria-label', machineText('warMachine.stats'))
  for (const [stat, messageKey] of STAT_LABELS) {
    const value = stats[stat]
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      continue
    }
    const row = document.createElement('div')
    const label = document.createElement('dt')
    label.textContent = machineText(messageKey)
    const amount = document.createElement('dd')
    const suffix = stat === 'damagePercent' ? '%' : ''
    amount.textContent = number.format(value) + suffix
    row.append(label, amount)
    grid.append(row)
  }
  return grid
}
function machineAction(label, artifact, mode, disabled) {
  const button = createTonalButtonSource(label, disabled)
  button.dataset['warMachine'] = String(artifact)
  button.dataset['warMachineActive'] = mode
  return button
}
function participationSource(machine, artifact, canChange) {
  const service = document.createElement('div')
  service.className = 'war-machine-card__service'
  const state = document.createElement('div')
  state.className = 'war-machine-card__status'
  const status = document.createElement('p')
  status.textContent = machineText(
    machine.active ? 'warMachine.inService' : 'warMachine.inReserve',
  )
  state.append(status)
  if (machine.fieldOnly) {
    const note = document.createElement('p')
    note.className = 'war-machine-card__note'
    note.textContent = machineText('warMachine.fieldOnly')
    state.append(note)
  }
  const action = machineText(
    machine.active ? 'warMachine.hold' : 'warMachine.return',
  )
  const toggle = machineAction(
    action,
    artifact,
    machine.active ? '0' : '1',
    !canChange,
  )
  toggle.setAttribute('aria-label', `${action} · ${machine.name}`)
  service.append(state, toggle)
  return service
}
function machineHeader(machine, icon) {
  const header = document.createElement('header')
  header.className = 'war-machine-card__header'
  if (icon !== undefined) {
    const image = document.createElement('canvas')
    image.className = 'war-machine-card__image'
    image.width = MACHINE_ICON_EDGE
    image.height = MACHINE_ICON_EDGE
    image.dataset['artifactIcon'] = String(icon)
    image.setAttribute('aria-hidden', 'true')
    header.append(image)
  }
  const identity = document.createElement('div')
  identity.className = 'war-machine-card__identity'
  const title = document.createElement('h3')
  title.className = 'ui-card-title'
  title.textContent = machine.name
  if (Number.isInteger(machine.level)) {
    const level = document.createElement('span')
    level.className = 'war-machine-card__level'
    level.textContent = `${machineText('heroSheet.level')} ${machine.level}`
    title.append(level)
  }
  identity.append(title)
  if (Number.isInteger(machine.count)) {
    const count = document.createElement('p')
    count.className = 'war-machine-card__quantity'
    count.textContent = `${machineText('warMachine.quantity')} · ${machine.count}`
    identity.append(count)
  }
  header.append(identity)
  return header
}
export function warMachineSources(
  machines,
  { canChange = false, equipped = [] } = {},
) {
  if (machines.length === 0) {
    const empty = document.createElement('p')
    empty.textContent = machineText('warMachine.empty')
    return [empty]
  }
  const icons = new Map()
  for (const { slot, icon, name } of equipped) {
    const reservedSlot =
      slot >= MACHINE_ICON_FIRST_SLOT && slot <= MACHINE_ICON_LAST_SLOT
    const hasIcon = typeof icon === 'number' && Number.isInteger(icon)
    if (reservedSlot && hasIcon) {
      icons.set(name, icon)
    }
  }
  return machines.map((machine) => {
    const { name, stats, artifact, discard } = machine
    const card = document.createElement('section')
    card.className = 'hero-specialty war-machine-card'
    card.append(machineHeader(machine, icons.get(name)))
    if (stats) {
      card.append(statsSource(stats))
    }
    if (typeof artifact === 'number' && Number.isInteger(artifact)) {
      card.append(participationSource(machine, artifact, Boolean(canChange)))
    }
    if (typeof discard === 'number' && Number.isInteger(discard)) {
      card.append(
        machineAction(
          machineText('warMachine.destroy'),
          discard,
          MACHINE_DISCARD_COMMAND,
          !canChange,
        ),
      )
    }
    return card
  })
}
