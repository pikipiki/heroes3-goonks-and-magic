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
import type {
  ArmyViewOptions,
  DrawnArmy,
  TroopPortraitSource,
} from './hero-army-view.types.mjs'
import type { TroopUnit } from './hero-sheet-data.mjs'
import type { CreatureStatRow } from './ui/data-display.types.mjs'
import type { HeroArmyDockState } from '../components/hero/HeroArmyDock/HeroArmyDock.types'
import type { HeroArmyPanelState } from '../components/hero/HeroArmyPanel/HeroArmyPanel.types'
import type {
  HeroArmyPortrait,
  HeroArmyPortraitCanvas,
  HeroArmySlotProps,
  HeroArmySlotUnit,
  HeroArmyStat,
} from '../components/hero/HeroArmySlot/HeroArmySlot.types'

const ARMY_PANEL = '.hero-army-panel'
const SPLIT_EDITOR = '.hero-army-split-amount'

export const partOf = <Kind extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
): Kind => required(root.querySelector<Kind>(selector), selector)

export function focusPart(root: ParentNode, selector: string) {
  root.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
}

function slotPortrait(
  unit: TroopUnit,
  portraitSource: TroopPortraitSource,
): HeroArmyPortrait {
  const source = portraitSource(unit)
  const canvas: HeroArmyPortraitCanvas = {
    kind: 'canvas',
    creatureId: String(Number(unit.id)),
    creatureKey: creaturePortraitKey(unit),
    label: creaturePortraitLabel(unit),
  }
  if (!source) {
    return canvas
  }

  const fallback: HeroArmyPortraitCanvas = { ...canvas, creatureKey: '' }

  return { kind: 'image', source, alt: unit.name, fallback }
}

function slotStat([
  statKey,
  label,
  abbreviation,
  value,
]: CreatureStatRow): HeroArmyStat {
  const text = String(value)

  return { key: statKey, label, abbreviation, value: text }
}

function slotUnit(
  unit: TroopUnit,
  portraitSource: TroopPortraitSource,
): HeroArmySlotUnit {
  const { count, name, shooter } = unit
  const countLabel = `× ${count}`
  const shooterLabel = shooter
    ? readMessage('heroArmy.slot.ranged', getLanguage())
    : undefined
  const portrait = slotPortrait(unit, portraitSource)
  const stats = creatureStatRows(unit).map(slotStat)

  return { name, countLabel, shooterLabel, portrait, stats }
}

function describeSlot(
  { session, portraitSource }: ArmyViewOptions,
  troop: TroopUnit | null,
  slot: number,
  emptyLabel: string,
): HeroArmySlotProps {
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

export function createArmyView(options: ArmyViewOptions) {
  const { dockActions, mount, onUpgradeAll, panel, session } = options
  const panelSource = createStateStore(readPanel())
  const dockSource = createStateStore(
    describeHeroArmyDock(session, null, false, 0),
  )
  let dockRevision = 0
  let drawn: DrawnArmy | undefined

  const heroKey = () => heroOf(session).id ?? heroOf(session).name

  function readPanel(): HeroArmyPanelState {
    const language = getLanguage()
    const emptyLabel = readMessage('heroArmy.slot.empty', language)
    const upgradeLabel = readMessage('heroArmy.upgradeAll', language)
    const upgradeDisabled = cannotUpgrade(session)
    const slots = troopsOf(session).map((troop, slot) =>
      describeSlot(options, troop, slot, emptyLabel),
    )

    return { slots, upgradeLabel, upgradeDisabled }
  }

  function mountPanel(grid: Element): void {
    panelSource.publish(readPanel())
    showHeroArmyPanel(grid, { state: panelSource, onUpgradeAll })
    drawn = {
      heroKey: heroKey(),
      french: isFrench(),
      owned: isOwned(heroOf(session)),
    }
  }

  function readDock(selected: TroopUnit | null): HeroArmyDockState {
    dockRevision += 1

    return describeHeroArmyDock(session, selected, mount.mounted, dockRevision)
  }

  function mountDock(grid: Element, selected: TroopUnit | null): void {
    const host = document.createElement('div')
    host.className = 'hero-army-dock-tools ui-action-dock'
    host.toggleAttribute('data-ui-actions', true)
    host.toggleAttribute('data-react-hero-army-dock', true)
    grid.after(host)
    dockSource.publish(readDock(selected))
    showHeroArmyDock(host, { state: dockSource, actions: dockActions })
  }

  function refreshDock(selected: TroopUnit | null): void {
    const dock = readDock(selected)
    updateScreen(() => dockSource.publish(dock))
  }

  function editsSplit(): boolean {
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
    patch(selected: TroopUnit | null) {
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

export type ArmyView = ReturnType<typeof createArmyView>
