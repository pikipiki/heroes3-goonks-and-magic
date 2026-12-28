import { Button } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CommanderTreeChoiceProps } from './CommanderTreeChoice.types'

export function CommanderTreeChoice({
  choiceId,
  label,
  selected,
  onChoose,
}: CommanderTreeChoiceProps): ReactNode {
  return (
    <Button
      type="button"
      variant="outlined"
      data-tree-choose={choiceId}
      aria-pressed={selected}
      data-mui-component="Button"
      onClick={() => onChoose(choiceId)}
    >
      {label}
    </Button>
  )
}
