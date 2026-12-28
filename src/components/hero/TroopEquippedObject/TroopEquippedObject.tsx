import { Button, Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TroopEquippedObjectProps } from './TroopEquippedObject.types'

export function TroopEquippedObject({
  name,
  description,
  removeLabel,
  artwork,
  removeDisabled,
  onRemove,
}: TroopEquippedObjectProps): ReactNode {
  return (
    <>
      {artwork}
      <strong>{name}</strong>
      <Typography component="p">{description}</Typography>
      <Button
        type="button"
        variant="outlined"
        data-troop-remove
        disabled={removeDisabled}
        onClick={onRemove}
      >
        {removeLabel}
      </Button>
    </>
  )
}
