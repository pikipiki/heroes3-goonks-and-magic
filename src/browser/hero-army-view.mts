import { paintCreaturePortraits } from './creature-portraits.mjs'
import {
  cannotSplit,
  cannotUpgrade,
  heroSlotMarkup,
  isArmyTarget,
  troopsOf,
} from './hero-army-markup.mjs'
import type { TroopPortrait } from './hero-army-markup.mjs'
import { heroOf, isFrench, isOwned, translated } from './hero-sheet-data.mjs'
import type { HeroSession, TroopUnit } from './hero-sheet-data.mjs'
import { required } from './required-value.mjs'
import type { PanelMount } from './ui/material-components.mjs'
import { renderMarkup } from './ui/material-components.mjs'

interface DrawnArmy {
  readonly heroKey: number | string | undefined
  readonly french: boolean
  readonly owned: boolean
  readonly slots: readonly (TroopUnit | null)[]
}

interface ArmyViewOptions {
  readonly panel: HTMLElement
  readonly mount: PanelMount
  readonly session: HeroSession
  readonly portrait: TroopPortrait
}

const slotContent = '.hero-army-slot-content,.hero-army-empty-content'

export const partOf = <Kind extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
): Kind => required(root.querySelector<Kind>(selector), selector)

const copyTroops = (session: HeroSession) =>
  troopsOf(session).map((unit) => unit && { ...unit })

export function focusPart(root: ParentNode, selector: string) {
  root.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
}

function createSplitEditor(panel: Element, { splitAmount }: HeroSession) {
  const editor = document.createElement('div')
  editor.className = 'hero-army-split-amount'
  partOf(panel, '.hero-army-split-toggle').after(editor)
  renderMarkup(
    editor,
    `<button type="button" data-hero-split-delta="-1" aria-label="${translated('Decrease quantity', 'Diminuer la quantité')}">−</button>
    <input type="number" id="hero-army-split-num" aria-label="${translated('Split quantity', 'Quantité à scinder')}" min="1" value="${splitAmount}">
    <button type="button" data-hero-split-delta="1" aria-label="${translated('Increase quantity', 'Augmenter la quantité')}">+</button>`,
  )

  return editor
}

function patchSlot(
  { portrait, session }: ArmyViewOptions,
  button: HTMLElement,
  previous: TroopUnit | null | undefined,
) {
  const slot = Number(button.dataset['armySlot'])
  const unit = troopsOf(session)[slot] ?? null
  const selected = session.armySlot === slot
  button.classList.toggle('hero-army-empty', !unit)
  button.classList.toggle('selected', selected)
  button.classList.toggle('can-target', isArmyTarget(session, slot))
  button.setAttribute('aria-pressed', String(selected))
  if (JSON.stringify(unit) === JSON.stringify(previous)) return false

  const place = slot + 1
  button.setAttribute(
    'aria-label',
    unit
      ? `${unit.name} × ${unit.count}`
      : translated(`Empty slot #${place}`, `Emplacement libre #${place}`),
  )
  const template = document.createElement('template')
  template.innerHTML = heroSlotMarkup(session, slot, unit, portrait)
  partOf(button, slotContent).replaceWith(partOf(template.content, slotContent))

  return true
}

export function createArmyView(options: ArmyViewOptions) {
  const { mount, panel, session } = options
  let splitEditor: HTMLElement | undefined
  let drawn: DrawnArmy | undefined

  const heroKey = () => heroOf(session).id ?? heroOf(session).name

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
    remember() {
      drawn = {
        heroKey: heroKey(),
        french: isFrench(),
        owned: isOwned(heroOf(session)),
        slots: copyTroops(session),
      }
    },
    patch(selected: TroopUnit | null) {
      const container = panel.querySelector('.hero-army-slots')
      if (
        !container ||
        !drawn ||
        drawn.heroKey !== heroKey() ||
        drawn.french !== isFrench() ||
        drawn.owned !== isOwned(heroOf(session))
      )
        return false

      const { slots } = drawn
      const buttons = [
        ...container.querySelectorAll<HTMLElement>('[data-army-slot]'),
      ]
      const changed = buttons.map((button, slot) =>
        patchSlot(options, button, slots[slot]),
      )
      drawn = { ...drawn, slots: copyTroops(session) }
      if (changed.includes(true)) paintCreaturePortraits(container)

      patchDock(selected)

      return true
    },
  }
}

export type ArmyView = ReturnType<typeof createArmyView>
