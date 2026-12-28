import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { TownArtProps } from './TownArt.types'

export function TownArt({ town }: TownArtProps): ReactNode {
  return (
    <Box component="figure" className="lobby-faction-art">
      {town?.backdrop && <Box component="img" src={town.backdrop} alt="" />}
      {town?.crest && (
        <Box
          component="img"
          className="lobby-castle-symbol"
          src={town.crest}
          alt=""
        />
      )}
    </Box>
  )
}
