import type { HostedDeleteConfirmationLabels } from '../../pages/HostedDeleteConfirmation/mountHostedDelete.types.js'
import type { HostedMapLoadingNoticeProps } from '../../components/online/HostedMapLoadingNotice/HostedMapLoadingNotice.types'
import type { HostedMapRowCaptionProps } from '../../components/online/HostedMapRowCaption/HostedMapRowCaption.types'
import type { HostedCastleCardCopyProps } from '../../components/online/HostedCastleCardCopy/HostedCastleCardCopy.types.js'
import type { HostedCastleChoiceCopyProps } from '../../components/online/HostedCastleChoiceCopy/HostedCastleChoiceCopy.types.js'
import type { HostedFactionArtwork } from '../../pages/HostedCastlePresentation/mountHostedCastle.types.js'

export declare function showHostedMapNotice(
  host: Element,
  notice: HostedMapLoadingNoticeProps,
): void

export declare function showHostedMapRow(
  host: Element,
  caption: HostedMapRowCaptionProps,
): void

export declare function showHostedCastleChoice(
  host: Element,
  artwork: HostedFactionArtwork,
  labels: HostedCastleChoiceCopyProps,
): void

export declare function showHostedCastleCard(
  host: Element,
  artwork: HostedFactionArtwork,
  labels: HostedCastleCardCopyProps,
): void

export declare function showHostedDeleteConfirmation(
  host: Element,
  labels: HostedDeleteConfirmationLabels,
): void
