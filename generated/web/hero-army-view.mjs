import {
  creaturePortraitKey,
  creaturePortraitLabel,
  paintCreaturePortrait,
} from './creature-portraits.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { describeHeroArmyDock } from './hero-army-dock-state.mjs'
import {
  cannotUpgrade,
  heroSlotLabel,
  isArmyTarget,
  troopsOf,
} from './hero-army-markup.mjs'
import { heroOf, isFrench, isOwned } from './hero-sheet-data.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { creatureStatRows } from './ui/data-display.mjs'
import {
  readMessage,
  showHeroArmyDock,
  showHeroArmyPanel,
  updateScreen,
} from './ui/mui-runtime.mjs'
const ARMY_PANEL = '.hero-army-panel'
const SPLIT_EDITOR = '.hero-army-split-amount'
export const partOf = (root, selector) =>
  required(root.querySelector(selector), selector)
export function focusPart(root, selector) {
  root.querySelector(selector)?.focus({ preventScroll: true })
}
function slotPortrait(unit, portraitSource) {
  const source = portraitSource(unit)
  const canvas = {
    kind: 'canvas',
    creatureId: String(Number(unit.id)),
    creatureKey: creaturePortraitKey(unit),
    label: creaturePortraitLabel(unit),
  }
  if (!source) {
    return canvas
  }
  const fallback = { ...canvas, creatureKey: '' }
  return { kind: 'image', source, alt: unit.name, fallback }
}
function slotStat([statKey, label, abbreviation, value]) {
  const text = String(value)
  return { key: statKey, label, abbreviation, value: text }
}
function slotUnit(unit, portraitSource) {
  const { count, name, shooter } = unit
  const countLabel = `× ${count}`
  const shooterLabel = shooter
    ? readMessage('heroArmy.slot.ranged', getLanguage())
    : undefined
  const portrait = slotPortrait(unit, portraitSource)
  const stats = creatureStatRows(unit).map(slotStat)
  return { name, countLabel, shooterLabel, portrait, stats }
}
function describeSlot({ session, portraitSource }, troop, slot, emptyLabel) {
  const slotLabel = `#${slot + 1}`
  const accessibleLabel = heroSlotLabel(troop, slot)
  const selected = session.armySlot === slot
  const target = isArmyTarget(session, slot)
  const unit = troop ? slotUnit(troop, portraitSource) : null
  return {
    slot,
    slotLabel,
    accessibleLabel,
    emptyLabel,
    selected,
    target,
    unit,
    paintCanvas: paintCreaturePortrait,
  }
}
export function createArmyView(options) {
  const { dockActions, mount, onUpgradeAll, panel, session } = options
  const panelSource = createStateStore(readPanel())
  const dockSource = createStateStore(
    describeHeroArmyDock(session, null, false, 0),
  )
  let dockRevision = 0
  let drawn
  const heroKey = () => heroOf(session).id ?? heroOf(session).name
  function readPanel() {
    const language = getLanguage()
    const emptyLabel = readMessage('heroArmy.slot.empty', language)
    const upgradeLabel = readMessage('heroArmy.upgradeAll', language)
    const upgradeDisabled = cannotUpgrade(session)
    const slots = troopsOf(session).map((troop, slot) =>
      describeSlot(options, troop, slot, emptyLabel),
    )
    return { slots, upgradeLabel, upgradeDisabled }
  }
  function mountPanel(grid) {
    panelSource.publish(readPanel())
    showHeroArmyPanel(grid, { state: panelSource, onUpgradeAll })
    drawn = {
      heroKey: heroKey(),
      french: isFrench(),
      owned: isOwned(heroOf(session)),
    }
  }
  function readDock(selected) {
    dockRevision += 1
    return describeHeroArmyDock(session, selected, mount.mounted, dockRevision)
  }
  function mountDock(grid, selected) {
    const host = document.createElement('div')
    host.className = 'hero-army-dock-tools ui-action-dock'
    host.toggleAttribute('data-ui-actions', true)
    host.toggleAttribute('data-react-hero-army-dock', true)
    grid.after(host)
    dockSource.publish(readDock(selected))
    showHeroArmyDock(host, { state: dockSource, actions: dockActions })
  }
  function refreshDock(selected) {
    const dock = readDock(selected)
    updateScreen(() => dockSource.publish(dock))
  }
  function editsSplit() {
    const editor = panel.querySelector(SPLIT_EDITOR)
    return editor?.contains(document.activeElement) ?? false
  }
  return {
    heroKey,
    drewAnotherHero: () => drawn?.heroKey !== heroKey(),
    editsSplit,
    mountDock,
    mountPanel,
    refreshDock,
    patch(selected) {
      const container = panel.querySelector(ARMY_PANEL)
      if (
        !container ||
        !drawn ||
        drawn.heroKey !== heroKey() ||
        drawn.french !== isFrench() ||
        drawn.owned !== isOwned(heroOf(session))
      )
        return false
      const armyPanel = readPanel()
      const dock = readDock(selected)
      updateScreen(() => {
        panelSource.publish(armyPanel)
        dockSource.publish(dock)
      })
      return true
    },
  }
}
