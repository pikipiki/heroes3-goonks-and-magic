import { createElement } from 'react'

import type { ReactNode } from 'react'
import type { NativeOptionLabelInput } from './native-option-label.types.mts'

const DEFAULT_LITERAL = false

export function optionLabel({
  label,
  literal = DEFAULT_LITERAL,
}: NativeOptionLabelInput): ReactNode {
  if (literal) {
    return createElement('bdi', { translate: 'no' }, label)
  }

  return label
}
