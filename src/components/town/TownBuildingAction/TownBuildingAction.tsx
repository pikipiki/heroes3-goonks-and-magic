import { Button } from '../../../ui/components.mjs'

import type { ReactNode } from 'react'
import type { TownBuildingActionProps } from './TownBuildingAction.types'

export function TownBuildingAction({
  label,
  disabled,
}: TownBuildingActionProps): ReactNode {
  return (
    <Button
      type="button"
      variant="contained"
      className="primary"
      data-building-action
      disabled={disabled}
    >
      {label}
    </Button>
  )
}
