import { HostedCastleCardCopy } from '../../components/online/HostedCastleCardCopy/HostedCastleCardCopy'
import { HostedCastleChoiceCopy } from '../../components/online/HostedCastleChoiceCopy/HostedCastleChoiceCopy'
import { Box } from '../../components/material/components.mjs'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { ReactNode } from 'react'
import type { HostedCastleCardCopyProps } from '../../components/online/HostedCastleCardCopy/HostedCastleCardCopy.types'
import type { HostedCastleChoiceCopyProps } from '../../components/online/HostedCastleChoiceCopy/HostedCastleChoiceCopy.types'
import type { HostedFactionArtwork } from './mountHostedCastle.types'

function factionFigure([backdrop, crest]: HostedFactionArtwork): ReactNode {
  return (
    <Box component="figure" className="lobby-faction-art">
      <Box component="img" src={backdrop} alt="" />
      <Box component="img" src={crest} alt="" className="lobby-castle-symbol" />
    </Box>
  )
}

export function showHostedCastleChoice(
  host: Element,
  artwork: HostedFactionArtwork,
  labels: HostedCastleChoiceCopyProps,
): void {
  renderScreen(
    host,
    <>
      {factionFigure(artwork)}
      <HostedCastleChoiceCopy {...labels} />
    </>,
  )
}

export function showHostedCastleCard(
  host: Element,
  artwork: HostedFactionArtwork,
  labels: HostedCastleCardCopyProps,
): void {
  renderScreen(
    host,
    <>
      {factionFigure(artwork)}
      <HostedCastleCardCopy {...labels} />
    </>,
  )
}
