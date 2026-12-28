import { Box } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { CommanderDockArtProps } from './CommanderDockArt.types'

const ATLAS_SIZE = 48
const FALLBACK_SIZE = 24

export function CommanderDockArt(props: CommanderDockArtProps): ReactElement {
  if (props.kind === 'atlas') {
    return (
      <Box
        component="canvas"
        className="hero-icon"
        width={ATLAS_SIZE}
        height={ATLAS_SIZE}
        data-hero-icon={props.index}
        aria-hidden="true"
      />
    )
  }

  return (
    <Box
      component="img"
      src={props.source}
      width={FALLBACK_SIZE}
      height={FALLBACK_SIZE}
      alt=""
    />
  )
}
