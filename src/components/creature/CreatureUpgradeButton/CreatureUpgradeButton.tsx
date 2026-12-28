import { Button } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { CreatureUpgradeButtonProps } from './CreatureUpgradeButton.types'

export function CreatureUpgradeButton({
  accessibleLabel,
  caption,
  identifier,
  unavailable,
}: CreatureUpgradeButtonProps): ReactElement {
  return (
    <Button
      aria-label={accessibleLabel}
      data-mui-component="Button"
      data-upgrade={identifier}
      disabled={unavailable}
      type="button"
      variant="outlined"
    >
      {caption}
    </Button>
  )
}
