import { useState } from 'react'
import { Box } from '../../../components/material/components.mjs'
import type { ReactElement } from 'react'
import type {
  CreaturePortraitCanvasProps,
  CreaturePortraitProps,
} from './CreaturePortrait.types'

const PORTRAIT_SIZE = 96

function PortraitCanvas({
  portrait,
  paintCanvas,
}: CreaturePortraitCanvasProps): ReactElement {
  function connectCanvas(canvas: HTMLCanvasElement | null): void {
    if (canvas) {
      paintCanvas(canvas)
    }
  }

  return (
    <Box
      component="canvas"
      ref={connectCanvas}
      className="unit-portrait"
      width={PORTRAIT_SIZE}
      height={PORTRAIT_SIZE}
      data-creature-portrait={portrait.creatureId}
      data-creature-key={portrait.creatureKey}
      role="img"
      aria-label={portrait.label}
    />
  )
}

function PortraitArtwork({
  portrait,
  paintCanvas,
}: CreaturePortraitProps): ReactElement {
  const [failed, setFailed] = useState(false)

  function fallBack(): void {
    setFailed(true)
  }

  if (portrait.kind === 'canvas') {
    return <PortraitCanvas portrait={portrait} paintCanvas={paintCanvas} />
  }

  if (failed) {
    return (
      <PortraitCanvas portrait={portrait.fallback} paintCanvas={paintCanvas} />
    )
  }

  return (
    <Box
      component="img"
      src={portrait.source}
      alt={portrait.alt}
      data-native-portrait={portrait.fallback.creatureId}
      data-react-hero-portrait
      onError={fallBack}
    />
  )
}

export function CreaturePortrait({
  portrait,
  paintCanvas,
}: CreaturePortraitProps): ReactElement {
  const portraitKey =
    portrait.kind === 'image'
      ? JSON.stringify([
          portrait.kind,
          portrait.source,
          portrait.fallback.creatureId,
          portrait.fallback.creatureKey,
        ])
      : JSON.stringify([
          portrait.kind,
          portrait.creatureId,
          portrait.creatureKey,
        ])

  return (
    <PortraitArtwork
      key={portraitKey}
      portrait={portrait}
      paintCanvas={paintCanvas}
    />
  )
}
