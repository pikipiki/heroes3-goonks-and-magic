import { useCallback } from 'react'
import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { RankingRadarProps } from './RankingRadar.types'

export function RankingRadar({
  model,
  describedBy,
  draw,
}: RankingRadarProps): ReactNode {
  const attach = useCallback(
    (host: HTMLElement) => draw(host, model),
    [draw, model],
  )

  return (
    <Box
      className="guild-radar-chart"
      aria-describedby={describedBy}
      ref={attach}
    />
  )
}
