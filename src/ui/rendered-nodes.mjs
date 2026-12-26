import { cloneElement, createElement } from 'react'

export function uniqueKeys(children) {
  const seen = new Map()
  return children.map((child) => {
    if (!child?.key) return child
    const copies = seen.get(child.key) ?? 0
    seen.set(child.key, copies + 1)
    return copies
      ? cloneElement(child, { key: `${child.key}#${copies}` })
      : child
  })
}

export function restoreReplacedText(snapshot) {
  for (const { parent, children } of snapshot) {
    const holdsText =
      parent.matches('button[data-mui-component]') ||
      (children.length === 1 && children[0].nodeType === Node.TEXT_NODE)
    if (!holdsText || !children.length) continue
    if (children.some((child) => child.parentNode)) continue
    parent.replaceChildren(...children)
  }
}

export function optionLabel({ label, literal }) {
  return literal ? createElement('bdi', { translate: 'no' }, label) : label
}

export function propsFor(node) {
  const props = {}
  for (const attr of node.attributes) {
    if (attr.name === 'style') {
      const style = {}
      for (const key of node.style)
        style[
          key.startsWith('--')
            ? key
            : key.replace(/-([a-z])/g, (match, letter) => letter.toUpperCase())
        ] = node.style.getPropertyValue(key)
      props.style = style
    } else {
      const key =
        {
          class: 'className',
          for: 'htmlFor',
          tabindex: 'tabIndex',
          readonly: 'readOnly',
          maxlength: 'maxLength',
          colspan: 'colSpan',
          rowspan: 'rowSpan',
          autofocus: 'autoFocus',
        }[attr.name] || attr.name
      if (
        [
          'disabled',
          'hidden',
          'multiple',
          'required',
          'checked',
          'selected',
          'open',
        ].includes(key)
      )
        props[key] = true
      else props[key] = attr.value
    }
  }
  if (node.tagName === 'INPUT') {
    if ('value' in props) {
      props.defaultValue = props.value
      delete props.value
    }
    if ('checked' in props) {
      props.defaultChecked = props.checked
      delete props.checked
    }
  }
  return props
}

export function keepButtonClasses(button, renderButton) {
  function readClassName() {
    return button.getAttribute('class') || ''
  }

  function writeClassName(value) {
    const names = String(value).split(/\s+/)
    const custom = names.filter((name) => {
      const muiClass = name.startsWith('Mui') || name.startsWith('css-')

      return name.length > 0 && !muiClass
    })
    const { disabled, ...props } = propsFor(button)
    props.className = [...new Set(custom)].join(' ')
    props.variant = 'outlined'
    renderButton(props)
    button.classList.toggle('Mui-disabled', button.disabled)
  }

  Object.defineProperty(button, 'className', {
    configurable: true,
    get: readClassName,
    set: writeClassName,
  })
}
