import { createMaterialSelects } from '../material-select.mjs'
import { required } from '../required-value.mjs'
import { tabSelector, useTabs } from './control-tabs.mjs'
import { syncMaterialFields } from './mui-runtime.mjs'
import { decorateButton, uiText } from './primitives.mjs'

export { dismissMithrilAction, placeMithrilAction } from './mithril-action.mjs'
export { useNavigation } from './navigation.mjs'
export { useTabs } from './control-tabs.mjs'

export type ClickHandler<Node extends HTMLElement> = (
  this: Node,
  event: MouseEvent,
) => unknown

type MaterialSelects = ReturnType<typeof createMaterialSelects>

const choiceSelector = [
  '[data-choice-value],[data-hero-slot],[data-campaign-bonus],[data-variant]',
  '[data-dialog-choice],[data-dialog-info],[data-family-select],[data-tile-value]',
  '[data-spell],[data-guild-spell],[data-progression-choice],.army-troop',
  '.hero-army-slot,.hall-form,.market-grid button,.building-card',
  '.lobby-choice-card,.spell-tile,.progression-offer',
].join(',')
const compactFields =
  '.hall-quantity,.market-stepper,.deployment-quantity-tools,.amount-row,.army-transfer-tools,.exchange-quantity,.mobile-recruit-amount'
const managedInputs = '[type=hidden],[data-mui-field],[aria-hidden=true]'
const MATERIAL_FIELDS = '.MuiInputBase-root,.MuiCheckbox-root,.MuiRadio-root'
const managedButtons =
  '.MuiAccordionSummary-root,.MuiTab-root,.MuiStepButton-root'
const steppers = '.hall-quantity,.market-stepper,.deployment-quantity-tools'
const fields = new WeakMap<Element, MaterialSelects>()
interface ClickSlot {
  run: (event: MouseEvent) => unknown
}

const clicks = new WeakMap<HTMLElement, ClickSlot>()

export function useChoiceTile<Control extends HTMLElement>(
  button: Control,
): Control {
  button.classList.add('ui-choice-tile')
  const { className } = button
  button.className = className

  return button
}

export function useQuantityStepper<Stepper extends Element>(
  stepper: Stepper,
): Stepper {
  stepper.classList.add('ui-quantity-stepper')
  for (const button of stepper.querySelectorAll('button'))
    decorateButton(button)

  return stepper
}

function selectsOf(root: Element): MaterialSelects {
  const known = fields.get(root)
  if (known) return known

  const selects = createMaterialSelects(root)
  fields.set(root, selects)

  return selects
}

function styleInput(input: HTMLInputElement | HTMLTextAreaElement) {
  if (input.matches(managedInputs) || input.closest(MATERIAL_FIELDS)) return

  if (input.matches('[type=checkbox],[type=radio]')) {
    input.classList.add('ui-check-input')
    input.closest('label')?.classList.add('ui-check-field')
  } else if (input.type === 'range') input.classList.add('ui-slider')
  else
    input.classList.add(
      input.closest(compactFields) ? 'ui-compact-input' : 'ui-text-field',
    )
}

function translateHeroMove(button: HTMLElement) {
  const move = button.hasAttribute('data-hero-move')
    ? uiText('Move', 'Déplacer')
    : null
  const label = button.hasAttribute('data-hero-cancel')
    ? uiText('Cancel', 'Annuler')
    : move
  if (label && button.textContent !== label) button.textContent = label
}

function styleButton(button: HTMLElement) {
  if (
    button.matches(managedButtons) ||
    button.closest('[data-react-hero-artifact-dock],[data-react-hero-artifact-inventory]')
  ) {
    return
  }

  if (
    button.classList.contains('ui-icon-button') ||
    button.closest('.ui-popup')
  )
    return

  translateHeroMove(button)
  if (button.matches('.army-upgrade-all')) {
    button.classList.add('ui-action-tile')
    useChoiceTile(button)
  } else if (button.matches(choiceSelector)) useChoiceTile(button)
  else if (
    !button.matches(tabSelector) &&
    !button.classList.contains('material-select-trigger')
  )
    decorateButton(button)
}

function useTabGroups(root: Element) {
  const groups = [...root.querySelectorAll(tabSelector)]
    .filter((button) => !button.closest('.ui-popup'))
    .map((button) => required(button.parentElement, 'tab group'))
  for (const group of new Set(groups)) useTabs(group)
}

export function useScreenControls(root: Element): void {
  syncMaterialFields(root)
  selectsOf(root).update()
  for (const input of root.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement
  >('input,textarea'))
    styleInput(input)

  for (const summary of root.querySelectorAll('summary'))
    summary.classList.add('ui-disclosure')

  for (const button of root.querySelectorAll('button')) styleButton(button)

  useTabGroups(root)
  for (const stepper of root.querySelectorAll(steppers))
    useQuantityStepper(stepper)
}

export function setClickHandler<
  Node extends HTMLElement,
  Handler extends ClickHandler<Node> | null | undefined,
>(node: Node, handler: Handler): Handler {
  const run = (event: MouseEvent) => handler?.call(node, event)

  const known = clicks.get(node)
  if (known) {
    known.run = run

    return handler
  }

  const slot: ClickSlot = { run }
  clicks.set(node, slot)
  node.addEventListener('click', (event) => {
    if (slot.run(event) !== false) return

    event.preventDefault()
    event.stopPropagation()
  })

  return handler
}
