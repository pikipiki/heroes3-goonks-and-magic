import { useSyncExternalStore } from 'react'
import { Box, Typography } from '../../../ui/components.mjs'
import { TroopEquippedObject } from '../TroopEquippedObject/TroopEquippedObject'
import { TroopEquipmentEmpty } from '../TroopEquipmentEmpty/TroopEquipmentEmpty'
import { TroopEquipmentStats } from '../TroopEquipmentStats/TroopEquipmentStats'

import type { ReactNode } from 'react'
import type { TroopEquipmentCurrentProps } from './TroopEquipmentCurrent.types'

const ARTIFACT_SIZE = 64

export function TroopEquipmentCurrent({
  store,
}: TroopEquipmentCurrentProps): ReactNode {
  const { getSnapshot, subscribe } = store
  const { name, stats, emptyInstruction, item } = useSyncExternalStore(
    subscribe,
    getSnapshot,
  )

  return (
    <>
      <Typography component="h3" variant="h3">
        {name}
      </Typography>
      <TroopEquipmentStats stats={stats} />
      {item ? (
        <TroopEquippedObject
          name={item.name}
          description={item.description}
          removeLabel={item.removeLabel}
          removeDisabled={item.removeDisabled}
          artwork={
            <Box
              component="canvas"
              width={ARTIFACT_SIZE}
              height={ARTIFACT_SIZE}
              data-progression-icon={item.icon}
              aria-hidden
            />
          }
        />
      ) : (
        <TroopEquipmentEmpty instruction={emptyInstruction} />
      )}
    </>
  )
}
