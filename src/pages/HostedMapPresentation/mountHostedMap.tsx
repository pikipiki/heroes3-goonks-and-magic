import { HostedMapLoadingNotice } from '../../components/online/HostedMapLoadingNotice/HostedMapLoadingNotice'
import { HostedMapRowCaption } from '../../components/online/HostedMapRowCaption/HostedMapRowCaption'
import { Box } from '../../ui/components.mjs'
import { renderScreen } from '../../ui/runtime.mjs'

import type { HostedMapLoadingNoticeProps } from '../../components/online/HostedMapLoadingNotice/HostedMapLoadingNotice.types'
import type { HostedMapRowCaptionProps } from '../../components/online/HostedMapRowCaption/HostedMapRowCaption.types'

const MAP_PREVIEW_FALLBACK = './web/h3-theme/adventure-map.svg'

export function showHostedMapRow(
  host: Element,
  caption: HostedMapRowCaptionProps,
): void {
  renderScreen(
    host,
    <>
      <Box component="img" src={MAP_PREVIEW_FALLBACK} alt="" />
      <HostedMapRowCaption {...caption} />
    </>,
  )
}

export function showHostedMapNotice(
  host: Element,
  notice: HostedMapLoadingNoticeProps,
): void {
  renderScreen(host, <HostedMapLoadingNotice {...notice} />)
}
