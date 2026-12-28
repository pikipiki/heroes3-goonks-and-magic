import { Button } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type { OnlineScenarioRowProps } from './OnlineScenarioRow.types'

const PREVIEW_SIZE = 80

export function OnlineScenarioRow({
  identifier,
  name,
  details,
  selected,
  disabled,
  mountPreview,
}: OnlineScenarioRowProps): ReactElement {
  const hasDetails = details.length > 0
  const previewImage =
    mountPreview === undefined ? null : (
      <img
        alt=""
        width={PREVIEW_SIZE}
        height={PREVIEW_SIZE}
        ref={mountPreview}
      />
    )
  const choiceText = hasDetails ? (
    <>
      <span className="lobby-choice-name">{name}</span>
      <small className="online-scenario-details">{details}</small>
    </>
  ) : (
    name
  )

  return (
    <Button
      type="button"
      variant="outlined"
      data-mui-component="Button"
      data-room-action="choose-scenario"
      data-room-id={identifier}
      aria-pressed={selected}
      disabled={disabled}
    >
      {previewImage}
      {choiceText}
    </Button>
  )
}
