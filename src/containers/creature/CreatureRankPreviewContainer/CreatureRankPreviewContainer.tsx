import { CreatureRankSlider } from '../../../components/creature/CreatureRankSlider/CreatureRankSlider'
import { CreatureRankViewTabs } from '../../../components/creature/CreatureRankViewTabs/CreatureRankViewTabs'
import { useSource } from '../../../hooks/useSource'
import { Box } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CreatureRankPreviewContainerProps } from './CreatureRankPreviewContainer.types'

export function CreatureRankPreviewContainer({
  source,
  integrated,
  maximumRank,
  sliderLabel,
  tabsLabel,
  detailLabel,
  radarLabel,
  onRankChange,
  onSelect,
  attachView,
}: CreatureRankPreviewContainerProps): ReactNode {
  const { rank, caption, selectedView } = useSource(source)
  const workspaceClass = integrated
    ? 'creature-rank__workspace creature-rank__workspace--integrated'
    : 'creature-rank__workspace'

  return (
    <>
      <CreatureRankSlider
        accessibleLabel={sliderLabel}
        rank={rank}
        maximumRank={maximumRank}
        onRankChange={onRankChange}
      />
      <Box component="p" className="creature-rank__caption" data-rank-caption>
        {caption}
      </Box>
      <Box className={workspaceClass}>
        <CreatureRankViewTabs
          integrated={integrated}
          selectedView={selectedView}
          label={tabsLabel}
          detailLabel={detailLabel}
          radarLabel={radarLabel}
          onSelect={onSelect}
        />
        <Box className="creature-rank__view" ref={attachView} />
      </Box>
    </>
  )
}
