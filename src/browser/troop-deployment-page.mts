import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import {
  createUIElement,
  renderMaterialNodes,
} from './ui/material-components.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import type { MessageKey } from '../i18n/messages'
import type { TroopDeploymentPayload } from './engine/troop-deployment-schema.mjs'
import type {
  DeploymentDirectionControl,
  DeploymentPage,
  LayoutAttributes,
  LayoutChild,
} from './troop-deployment-page.types.mjs'

const TITLE_ID = 'troop-deployment-title'
const DIRECTIONS: readonly (number | null)[] = [7, 0, 1, 6, null, 2, 5, 4, 3]
const DIRECTION_NAME: readonly MessageKey[] = [
  'deployment.north',
  'deployment.northeast',
  'deployment.east',
  'deployment.southeast',
  'deployment.south',
  'deployment.southwest',
  'deployment.west',
  'deployment.northwest',
]

export function deploymentMessage(messageKey: MessageKey): string {
  return readMessage(messageKey, getLanguage())
}

function layoutPart<Name extends keyof HTMLElementTagNameMap>(
  tagName: Name,
  attributes: LayoutAttributes,
  ...children: LayoutChild[]
): HTMLElementTagNameMap[Name] {
  const part = document.createElement(tagName)
  for (const [name, value] of Object.entries(attributes)) {
    if (value === true) {
      part.toggleAttribute(name, true)
    } else {
      part.setAttribute(name, value)
    }
  }

  part.append(...children)

  return part
}

function quantityTools(): HTMLElement {
  const decrease = layoutPart('button', { 'data-deploy-delta': '-1' }, '−')
  const quantity = layoutPart('input', {
    'data-deploy-range': true,
    type: 'range',
    min: '1',
    step: '1',
    'aria-label': readMessage('deployment.quantity', 'en'),
  })
  const increase = layoutPart('button', { 'data-deploy-delta': '1' }, '+')
  const maximum = layoutPart(
    'button',
    { 'data-deploy-max': true },
    deploymentMessage('deployment.max'),
  )

  return layoutPart(
    'div',
    { class: 'deployment-quantity-tools' },
    decrease,
    quantity,
    increase,
    maximum,
  )
}

function deploymentFields(): HTMLElement {
  const troopLabel = layoutPart('span', { 'data-deploy-label': true })
  const troop = layoutPart('select', { 'data-deploy-troop': true })
  const troopField = layoutPart(
    'label',
    { class: 'progression-family' },
    troopLabel,
    troop,
  )
  const rule = layoutPart('p', { 'data-deploy-rule': true })
  const quantity = layoutPart('input', {
    'data-deploy-count': true,
    type: 'number',
    inputmode: 'numeric',
    min: '1',
    step: '1',
  })
  const quantityLabel = layoutPart('span', {
    'data-deploy-quantity-label': true,
  })
  const quantityField = layoutPart(
    'label',
    { class: 'deployment-quantity' },
    quantityLabel,
    quantity,
  )
  const tools = quantityTools()
  const targetLabel = layoutPart('p', { 'data-deploy-target-label': true })
  const targets = layoutPart('div', { class: 'deployment-targets' })
  const takeBack = layoutPart('input', {
    type: 'checkbox',
    'data-deploy-return': true,
  })
  const returnLabel = layoutPart('span', { 'data-deploy-return-label': true })
  const returnField = layoutPart(
    'label',
    { class: 'deployment-return' },
    takeBack,
    returnLabel,
  )

  return layoutPart(
    'div',
    { class: 'progression-scroll' },
    troopField,
    rule,
    quantityField,
    tools,
    targetLabel,
    targets,
    returnField,
  )
}

function deploymentFooter(): HTMLElement {
  const summary = layoutPart('p', {
    'aria-live': 'polite',
    'data-deploy-summary': true,
  })
  const confirm = layoutPart('button', {
    class: 'primary',
    'data-deploy-confirm': true,
  })
  const back = layoutPart('button', { 'data-deploy-back': true })

  return layoutPart(
    'footer',
    { 'data-ui-source-dock': 'true' },
    summary,
    confirm,
    back,
  )
}

function directionControls(grid: HTMLElement): DeploymentDirectionControl[] {
  const directions: DeploymentDirectionControl[] = []
  for (const direction of DIRECTIONS) {
    if (direction === null) {
      const origin = layoutPart('span', { class: 'deployment-origin' }, '◆')
      grid.append(origin)
      continue
    }

    const button = createUIElement('button')
    button.dataset['deployDirection'] = String(direction)
    const label = layoutPart('span', { 'data-deploy-direction-label': true })
    button.append(label)
    grid.append(button)
    directions.push({ direction, button, label })
  }

  return directions
}

function deploymentControl<Name extends keyof HTMLElementTagNameMap>(
  panel: HTMLElement,
  tagName: Name,
  name: string,
): HTMLElementTagNameMap[Name] {
  const element = panel.querySelector<HTMLElementTagNameMap[Name]>(
    `${tagName}[data-deploy-${name}]`,
  )

  return required(element, name)
}

export function mountDeploymentPage(panel: HTMLElement): DeploymentPage {
  const heading = layoutPart('h2', { id: TITLE_ID })
  const header = layoutPart('header', {}, heading)
  const fields = deploymentFields()
  const footer = deploymentFooter()
  renderMaterialNodes(panel, [header, fields, footer])

  const grid = required(
    panel.querySelector<HTMLElement>('.deployment-targets'),
    'deployment directions',
  )
  const directions = directionControls(grid)
  const title = required(
    panel.querySelector<HTMLElement>('h2'),
    'deployment title',
  )
  const controls = {
    label: deploymentControl(panel, 'span', 'label'),
    rule: deploymentControl(panel, 'p', 'rule'),
    troop: deploymentControl(panel, 'select', 'troop'),
    count: deploymentControl(panel, 'input', 'count'),
    range: deploymentControl(panel, 'input', 'range'),
    decrease: required(
      panel.querySelector<HTMLButtonElement>('[data-deploy-delta="-1"]'),
      'decrease deployment quantity',
    ),
    increase: required(
      panel.querySelector<HTMLButtonElement>('[data-deploy-delta="1"]'),
      'increase deployment quantity',
    ),
    max: deploymentControl(panel, 'button', 'max'),
    takeBack: deploymentControl(panel, 'input', 'return'),
    summary: deploymentControl(panel, 'p', 'summary'),
    confirm: deploymentControl(panel, 'button', 'confirm'),
    back: deploymentControl(panel, 'button', 'back'),
  }
  const quantityLabel = deploymentControl(panel, 'span', 'quantity-label')
  const targetLabel = deploymentControl(panel, 'p', 'target-label')
  const returnLabel = deploymentControl(panel, 'span', 'return-label')

  return {
    controls,
    directions,
    title,
    quantityLabel,
    targetLabel,
    returnLabel,
  }
}

export function setDeploymentText(element: HTMLElement, value: string): void {
  if (element.textContent !== value) {
    element.textContent = value
  }
}

export function paintDeploymentLabels(page: DeploymentPage): void {
  const { controls, title, quantityLabel, targetLabel, returnLabel } = page

  setDeploymentText(title, deploymentMessage('deployment.title'))
  setDeploymentText(controls.label, deploymentMessage('deployment.troop'))
  setDeploymentText(controls.rule, deploymentMessage('deployment.rule'))
  setDeploymentText(quantityLabel, deploymentMessage('deployment.quantity'))
  setDeploymentText(targetLabel, deploymentMessage('deployment.target'))
  setDeploymentText(returnLabel, deploymentMessage('deployment.takeBack'))
  setDeploymentText(controls.back, deploymentMessage('deployment.back'))
  setDeploymentText(controls.confirm, deploymentMessage('deployment.confirm'))
}

export function paintDeploymentDirections(
  page: DeploymentPage,
  targets: TroopDeploymentPayload['targets'],
  selected: number | null,
  waiting: boolean,
): void {
  for (const { button, direction, label } of page.directions) {
    const tile = targets.find((candidate) => candidate.direction === direction)
    const messageKey = required(DIRECTION_NAME[direction], 'direction name')
    const name = deploymentMessage(messageKey)
    const caption = tile ? `${name} · ${tile.x}, ${tile.y}` : name

    setDeploymentText(label, caption)
    button.disabled = waiting || !tile?.available
    button.setAttribute('aria-pressed', String(selected === direction))
  }
}
