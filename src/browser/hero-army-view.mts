import { paintCreaturePortraits } from './creature-portraits.mjs'
import {
  cannotSplit,
  cannotUpgrade,
  heroSlotMarkup,
  isArmyTarget,
  troopsOf,
} from './hero-army-markup.mjs'
import { heroOf, isFrench, isOwned, translated } from './hero-sheet-data.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { renderMaterialNodes } from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import type { TroopPortrait } from './hero-army-markup.mjs'
import type { HeroSession, TroopUnit } from './hero-sheet-data.mjs'
import type { PanelMount } from './ui/material-components.mjs'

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

const SLOT_CONTENT = '.hero-army-slot-content,.hero-army-empty-content'
const DECREASE_SPLIT_QUANTITY = -1
const INCREASE_SPLIT_QUANTITY = 1

export const partOf = <Kind extends Element = HTMLElement>(
  root: ParentNode,
  selector: string,
): Kind => required(root.querySelector<Kind>(selector), selector)

const copyTroops = (session: HeroSession) =>
  troopsOf(session).map((unit) => unit && { ...unit })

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
  partOf(button, SLOT_CONTENT).replaceWith(
    partOf(template.content, SLOT_CONTENT),
  )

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
