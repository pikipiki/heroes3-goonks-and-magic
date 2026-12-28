import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { ScenarioPictureProps } from './ScenarioPicture.types'

const EMBLEM = './web/h3-theme/adventure-map.svg'

export function ScenarioPicture({
  preview,
  description = '',
  emblem = false,
}: ScenarioPictureProps): ReactNode {
  const classes: string[] = []

  if (emblem) {
    classes.push('lobby-map-emblem')
  }

  if (preview) {
    classes.push('scenario-terrain-preview')
  }

  return (
    <Box
      component="img"
      className={classes.join(' ')}
      src={preview?.source ?? EMBLEM}
      alt={description}
      title={preview?.status === 'missing' ? description : undefined}
      loading="lazy"
      decoding="async"
      data-preview-ready={preview?.status === 'ready' || undefined}
    />
  )
}
