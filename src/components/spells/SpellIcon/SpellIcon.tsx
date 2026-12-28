import { useState } from 'react'
import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { MissingIcon, SpellIconProps } from './SpellIcon.types'

const NATIVE_WIDTH = 65
const NATIVE_HEIGHT = 64

export function SpellIcon({ spellId, pictures }: SpellIconProps): ReactNode {
  const [missing, setMissing] = useState<MissingIcon | null>(null)

  if (missing?.spellId !== spellId) {
    return (
      <Box
        component="img"
        className="spell-icon"
        decoding="sync"
        src={pictures.icon(spellId)}
        alt=""
        onError={() =>
          setMissing({ spellId, draw: pictures.findNative(spellId) })
        }
      />
    )
  }

  return missing.draw ? (
    <Box
      component="canvas"
      width={NATIVE_WIDTH}
      height={NATIVE_HEIGHT}
      ref={missing.draw}
    />
  ) : null
}
