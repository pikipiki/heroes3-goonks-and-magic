import { createElement } from 'react'

import type { ReactNode } from 'react'
import type { NativeOptionLabelInput } from './native-option-label.types.mts'

export function optionLabel({
  label,
  literal,
}: NativeOptionLabelInput): ReactNode {
  if (literal) {
    return createElement('bdi', { translate: 'no' }, label)
  }

  return label
}
