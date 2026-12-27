import { createElement } from 'react'
const DEFAULT_LITERAL = false
export function optionLabel({ label, literal = DEFAULT_LITERAL }) {
  if (literal) {
    return createElement('bdi', { translate: 'no' }, label)
  }
  return label
}
