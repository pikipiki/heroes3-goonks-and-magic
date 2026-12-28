import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { NativeSurfaceProps } from './NativeSurface.types'

export function NativeSurface({
  className,
  attach,
}: NativeSurfaceProps): ReactNode {
  return <Box className={className} ref={attach} />
}
