import { Box } from '../../components/material/components.mjs'
import { HostedMapRowCaption } from '../../components/online/HostedMapRowCaption/HostedMapRowCaption'
import { ScenarioPickerEmptyNotice } from '../../components/online/ScenarioPickerEmptyNotice/ScenarioPickerEmptyNotice'
import { HostedMapLoadingNotice } from '../../components/online/HostedMapLoadingNotice/HostedMapLoadingNotice'
import { HostedSavedSeatLabel } from '../../components/online/HostedSavedSeatLabel/HostedSavedSeatLabel'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { HostedMapRowCaptionProps } from '../../components/online/HostedMapRowCaption/HostedMapRowCaption.types'
import type { ScenarioPickerEmptyNoticeProps } from '../../components/online/ScenarioPickerEmptyNotice/ScenarioPickerEmptyNotice.types'
import type { HostedMapLoadingNoticeProps } from '../../components/online/HostedMapLoadingNotice/HostedMapLoadingNotice.types'
import type { HostedSavedSeatLabelProps } from '../../components/online/HostedSavedSeatLabel/HostedSavedSeatLabel.types'

const HOSTED_MAP_PLACEHOLDER = './web/h3-theme/adventure-map.svg'

export function showHostedMapRow(
  host: Element,
  props: HostedMapRowCaptionProps,
): void {
  renderScreen(
    host,
    <>
      <Box component="img" src={HOSTED_MAP_PLACEHOLDER} alt="" />
      <HostedMapRowCaption {...props} />
    </>,
  )
}

export function showScenarioPickerEmptyNotice(
  host: Element,
  props: ScenarioPickerEmptyNoticeProps,
): void {
  renderScreen(host, <ScenarioPickerEmptyNotice {...props} />)
}

export function showHostedMapLoadingNotice(
  host: Element,
  props: HostedMapLoadingNoticeProps,
): void {
  renderScreen(host, <HostedMapLoadingNotice {...props} />)
}

export function showHostedSavedSeatLabel(
  host: Element,
  props: HostedSavedSeatLabelProps,
): void {
  renderScreen(host, <HostedSavedSeatLabel {...props} />)
}
