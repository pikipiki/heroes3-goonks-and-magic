import { useState } from 'react'
import { Box } from '../../../components/material/components.mjs'
import { CreaturePortrait } from '../../media/CreaturePortrait/CreaturePortrait'
import type { ReactNode } from 'react'
import type { RecruitPortraitProps } from './RecruitPortrait.types'

export function RecruitPortrait({
  unit: { id: creatureId, key: creatureKey, name },
  picture,
}: RecruitPortraitProps): ReactNode {
  const [missing, setMissing] = useState('')

  if (picture && picture !== missing) {
    return (
      <Box
        component="img"
        src={picture}
        alt={name}
        onError={() => setMissing(picture)}
      />
    )
  }

  return (
    <CreaturePortrait
      creatureId={creatureId}
      creatureKey={creatureKey}
      label={name}
    />
  )
}
