import { createElement } from 'react'
export function optionLabel({ label, literal }) {
  if (literal) {
    return createElement('bdi', { translate: 'no' }, label)
  }
  return label
}
