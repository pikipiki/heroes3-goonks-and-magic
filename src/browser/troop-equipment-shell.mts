import { createUIElement } from './ui/material-components.mjs'
import { renderExistingChildren } from './ui/render.mjs'

const TITLE_ID = 'troop-equipment-title'
const STATUS_ID = 'troop-equipment-status'

function troopSelector(): HTMLLabelElement {
  const wrapper = document.createElement('label')
  wrapper.className = 'progression-family'
  const caption = document.createElement('span')
  caption.setAttribute('data-troop-label', '')
  const selector = document.createElement('select')
  selector.setAttribute('data-troop-select', '')
  wrapper.append(caption, selector)

  return wrapper
}

function inventoryBody(): HTMLDivElement {
  const body = document.createElement('div')
  body.className = 'progression-scroll'
  const current = document.createElement('section')
  current.className = 'troop-current'
  const title = document.createElement('h3')
  title.setAttribute('data-inventory-title', '')
  const inventory = document.createElement('div')
  inventory.className = 'troop-inventory'
  const status = document.createElement('p')
  status.id = STATUS_ID
  status.className = 'progression-summary'
  status.setAttribute('aria-live', 'polite')
  body.append(troopSelector(), current, title, inventory, status)

  return body
}

function equipmentActions(): HTMLElement {
  const footer = document.createElement('footer')
  const confirm = createUIElement('button')
  confirm.className = 'primary'
  confirm.setAttribute('data-troop-confirm', '')
  confirm.setAttribute('aria-describedby', STATUS_ID)
  const back = createUIElement('button')
  back.setAttribute('data-troop-back', '')
  footer.append(confirm, back)

  return footer
}

export function mountEquipmentShell(panel: HTMLElement): void {
  const header = document.createElement('header')
  const heading = document.createElement('h2')
  heading.id = TITLE_ID
  header.append(heading)
  panel.append(header, inventoryBody(), equipmentActions())
  renderExistingChildren(panel)
}
