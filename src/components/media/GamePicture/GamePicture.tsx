import { useState } from 'react'
import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { GamePictureProps } from './GamePicture.types'

export function GamePicture({
  source,
  className = '',
}: GamePictureProps): ReactNode {
  const [missingSource, setMissingSource] = useState('')

  if (!source || source === missingSource) {
    return null
  }

  return (
    <Box
      component="img"
      className={className}
      src={source}
      alt=""
      onError={() => setMissingSource(source)}
    />
  )
}
