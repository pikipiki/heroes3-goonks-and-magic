import { cloneElement, isValidElement } from 'react'

import type {
  NativeNodeSnapshot,
  ReactNodeProps,
} from './rendered-nodes.types.mjs'
import type { Key, ReactNode } from 'react'

export { optionLabel } from '../browser/ui/native-option-label.mjs'

const ATTRIBUTE_NAMES: Readonly<Record<string, string>> = {
  class: 'className',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  readonly: 'readOnly',
  maxlength: 'maxLength',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  autofocus: 'autoFocus',
}
const BOOLEAN_ATTRIBUTES = new Set([
  'disabled',
  'hidden',
  'multiple',
  'required',
  'checked',
  'selected',
  'open',
])

export function uniqueKeys(children: readonly ReactNode[]): ReactNode[] {
  const seen = new Map<Key, number>()

  return children.map((child) => {
    if (!isValidElement(child) || !child.key) {
      return child
    }

    const copies = seen.get(child.key) ?? 0
    seen.set(child.key, copies + 1)

    return copies
      ? cloneElement(child, { key: `${String(child.key)}#${copies}` })
      : child
  })
}

export function restoreReplacedText(
  snapshot: readonly NativeNodeSnapshot[],
): void {
  for (const { parent, children } of snapshot) {
    const holdsText =
      parent.matches('button[data-mui-component]') ||
      (children.length === 1 && children[0]?.nodeType === Node.TEXT_NODE)
    if (!holdsText || children.length === 0) {
      continue
    }

    if (children.some((child) => child.parentNode !== null)) {
      continue
    }

    parent.replaceChildren(...children)
  }
}

function upperCaseLetter(_match: string, letter: string): string {
  return letter.toUpperCase()
}

function inlineStyle(style: CSSStyleDeclaration): Record<string, string> {
  const properties: Record<string, string> = {}
  for (const property of style) {
    const reactProperty = property.startsWith('--')
      ? property
      : property.replace(/-([a-z])/g, upperCaseLetter)
    properties[reactProperty] = style.getPropertyValue(property)
  }

  return properties
}

export function propsFor(node: HTMLElement | SVGElement): ReactNodeProps {
  const props: ReactNodeProps = {}
  for (const attribute of node.attributes) {
    if (attribute.name === 'style') {
      props['style'] = inlineStyle(node.style)
    } else {
      const name = ATTRIBUTE_NAMES[attribute.name] || attribute.name
      props[name] = BOOLEAN_ATTRIBUTES.has(name) ? true : attribute.value
    }
  }

  if (node.tagName === 'INPUT') {
    if ('value' in props) {
      props['defaultValue'] = props['value']
      delete props['value']
    }

    if ('checked' in props) {
      props['defaultChecked'] = props['checked']
      delete props['checked']
    }
  }

  return props
}

export function keepButtonClasses(
  button: HTMLButtonElement,
  renderButton: (props: ReactNodeProps) => void,
): void {
  function readClassName(): string {
    return button.getAttribute('class') || ''
  }

  function writeClassName(value: unknown): void {
    const names = String(value).split(/\s+/)
    const custom = names.filter((name) => {
      const muiClass = name.startsWith('Mui') || name.startsWith('css-')

      return name.length > 0 && !muiClass
    })
    const props = propsFor(button)
    delete props['disabled']
    props['className'] = [...new Set(custom)].join(' ')
    props['variant'] = 'outlined'
    renderButton(props)
    button.classList.toggle('Mui-disabled', button.disabled)
  }

  Object.defineProperty(button, 'className', {
    configurable: true,
    get: readClassName,
    set: writeClassName,
  })
}
