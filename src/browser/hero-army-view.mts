import {
  creaturePortraitKey,
  creaturePortraitLabel,
  paintCreaturePortrait,
} from './creature-portraits.mjs'
import { createStateStore } from './engine/state-store.mjs'
import {
  cannotSplit,
  cannotUpgrade,
  heroSlotLabel,
  isArmyTarget,
  troopsOf,
} from './hero-army-markup.mjs'
import { heroOf, isFrench, isOwned } from './hero-sheet-data.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { creatureStatRows } from './ui/data-display.mjs'
import { renderMaterialNodes } from './ui/material-components.mjs'
import {
  readMessage,
  showHeroArmySlots,
  updateScreen,
} from './ui/mui-runtime.mjs'
import type {
  ArmyViewOptions,
  DrawnArmy,
  TroopPortraitSource,
} from './hero-army-view.types.mjs'
import type { HeroSession, TroopUnit } from './hero-sheet-data.mjs'
import type { CreatureStatRow } from './ui/data-display.types.mjs'
import type {
  HeroArmyPortrait,
  HeroArmyPortraitCanvas,
  HeroArmySlotProps,
  HeroArmySlotUnit,
  HeroArmyStat,
} from '../components/hero/HeroArmySlot/HeroArmySlot.types'

const ARMY_SLOTS = '.hero-army-slots'
const DECREASE_SPLIT_QUANTITY = -1
const INCREASE_SPLIT_QUANTITY = 1

export const partOf = <Kind extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
): Kind => required(root.querySelector<Kind>(selector), selector)

export function focusPart(root: ParentNode, selector: string) {
  root.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
}

function createSplitStep(
  amount: number,
  caption: string,
  label: string,
): HTMLButtonElement {
  const control = document.createElement('button')
  control.type = 'button'
  control.dataset['heroSplitDelta'] = String(amount)
  control.textContent = caption
  control.setAttribute('aria-label', label)

  return control
}

function createSplitEditor(
  panel: Element,
  { splitAmount }: HeroSession,
): HTMLElement {
  const editor = document.createElement('div')
  const input = document.createElement('input')
  const language = getLanguage()
  const decrease = readMessage('heroArmy.split.decrease', language)
  const increase = readMessage('heroArmy.split.increase', language)
  const quantity = readMessage('heroArmy.split.quantity', language)

  editor.className = 'hero-army-split-amount'
  input.type = 'number'
  input.id = 'hero-army-split-num'
  input.min = '1'
  input.defaultValue = String(splitAmount)
  input.setAttribute('aria-label', quantity)

  partOf(panel, '.hero-army-split-toggle').after(editor)
  renderMaterialNodes(editor, [
    createSplitStep(DECREASE_SPLIT_QUANTITY, '−', decrease),
    input,
    createSplitStep(INCREASE_SPLIT_QUANTITY, '+', increase),
  ])

  return editor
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
  const { mount, panel, session } = options
  const slotSource = createStateStore<readonly HeroArmySlotProps[]>([])
  let splitEditor: HTMLElement | undefined
  let drawn: DrawnArmy | undefined

  const heroKey = () => heroOf(session).id ?? heroOf(session).name

  function readSlots(): readonly HeroArmySlotProps[] {
    const emptyLabel = readMessage('heroArmy.slot.empty', getLanguage())

    return troopsOf(session).map((troop, slot) =>
      describeSlot(options, troop, slot, emptyLabel),
    )
  }

  function mountSlots(): void {
    const host = partOf(panel, ARMY_SLOTS)
    slotSource.publish(readSlots())
    showHeroArmySlots(host, { state: slotSource })
    drawn = {
      heroKey: heroKey(),
      french: isFrench(),
      owned: isOwned(heroOf(session)),
    }
  }

  function removeSplitEditor() {
    splitEditor?.remove()
    splitEditor = undefined
  }

  function updateSplitEditor(selected: TroopUnit | null | undefined) {
    if (!session.splitActive || !mount.mounted) {
      removeSplitEditor()

      return
    }

    splitEditor ??= createSplitEditor(panel, session)
    const quantity = partOf<HTMLInputElement>(splitEditor, 'input')
    quantity.max = String(required(selected, 'selected troop').count - 1)
    quantity.value = String(session.splitAmount)
  }

  function patchDock(selected: TroopUnit | null) {
    partOf<HTMLButtonElement>(panel, '[data-hero-upgrade-all]').disabled =
      cannotUpgrade(session)
    const manage = panel.querySelector<HTMLButtonElement>(
      '[data-hero-manage-troops]',
    )
    if (manage) manage.disabled = !selected || !session.state.turn

    const split = partOf<HTMLInputElement>(panel, '#hero-army-split')
    split.checked = session.splitActive
    split.disabled = cannotSplit(session, selected)
    updateSplitEditor(selected)
    partOf<HTMLButtonElement>(panel, '[data-hero-army-details]').disabled =
      !selected
  }

  return {
    heroKey,
    removeSplitEditor,
    updateSplitEditor,
    drewAnotherHero: () => drawn?.heroKey !== heroKey(),
    editsSplit: () => !!splitEditor?.contains(document.activeElement),
    mountSlots,
    patch(selected: TroopUnit | null) {
      const container = panel.querySelector(ARMY_SLOTS)
      if (
        !container ||
        !drawn ||
        drawn.heroKey !== heroKey() ||
        drawn.french !== isFrench() ||
        drawn.owned !== isOwned(heroOf(session))
      )
        return false

      const slots = readSlots()
      updateScreen(() => slotSource.publish(slots))

      patchDock(selected)

      return true
    },
  }
}

export type ArmyView = ReturnType<typeof createArmyView>
