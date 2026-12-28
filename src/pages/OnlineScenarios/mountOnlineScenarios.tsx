import { OnlineScenarioRow } from '../../components/online/OnlineScenarioRow/OnlineScenarioRow'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { ReactElement } from 'react'
import type {
  OnlineScenarioRowView,
  PreviewScenario,
} from '../../components/online/OnlineScenarioRow/OnlineScenarioRow.types'

function renderRow(
  {
    identifier,
    name,
    details,
    selected,
    disabled,
    previewPath,
    previewSelected,
  }: OnlineScenarioRowView,
  position: number,
  preview: PreviewScenario,
): ReactElement {
  function mountPreview(image: HTMLImageElement | null): void {
    if (image) {
      preview(image, previewPath)
    }
  }

  const rowKey = `${identifier}:${position}`
  const artwork = previewSelected ? mountPreview : undefined

  return (
    <OnlineScenarioRow
      key={rowKey}
      identifier={identifier}
      name={name}
      details={details}
      selected={selected}
      disabled={disabled}
      mountPreview={artwork}
    />
  )
}

export function showOnlineScenarioRows(
  host: Element,
  rows: readonly OnlineScenarioRowView[],
  preview: PreviewScenario,
): void {
  const choices = rows.map((option, position) =>
    renderRow(option, position, preview),
  )
  renderScreen(host, <>{choices}</>)
}
