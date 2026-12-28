import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type {
  OnlineRoomActionView,
  OnlineRoomChoiceSection,
  OnlineRoomEntryProps,
} from './OnlineRoomEntry.types'

export function OnlineRoomAction(
  actionView: OnlineRoomActionView,
): ReactElement {
  const { label, action, identifier, primary, disabled, pressed } = actionView
  const isPrimary = primary === true
  const buttonVariant = isPrimary ? 'contained' : 'outlined'
  const primaryClass = isPrimary ? 'primary' : undefined

  return (
    <Button
      type="button"
      className={primaryClass}
      variant={buttonVariant}
      data-mui-component="Button"
      data-room-action={action}
      data-room-id={identifier}
      disabled={disabled}
      aria-pressed={pressed}
    >
      {label}
    </Button>
  )
}

function renderRoomAction(actionView: OnlineRoomActionView): ReactElement {
  const identity = actionView.identifier ?? actionView.action

  return <OnlineRoomAction key={identity} {...actionView} />
}

function renderChoiceSection(section: OnlineRoomChoiceSection): ReactElement {
  const hasActions = section.actions.length > 0
  const emptyLabel = hasActions ? undefined : section.emptyLabel
  const actionItems = hasActions ? section.actions.map(renderRoomAction) : null

  return (
    <Box component="section" key={section.heading}>
      <Typography component="h3" variant="h3">
        {section.heading}
      </Typography>
      <Box className={section.layout}>
        {actionItems}
        {emptyLabel !== undefined ? (
          <Typography component="p" variant="body2">
            {emptyLabel}
          </Typography>
        ) : null}
      </Box>
    </Box>
  )
}

export function OnlineRoomEntry({
  sections,
  preview,
}: OnlineRoomEntryProps): ReactElement {
  return (
    <>
      {sections.map(renderChoiceSection)}
      {preview !== null ? (
        <Box component="section">
          <Typography component="h3" variant="h3">
            {preview.heading}
          </Typography>
          <Typography component="p" variant="body2">
            {preview.summary}
          </Typography>
          <Typography component="p" variant="body2" role="status">
            {preview.status}
          </Typography>
        </Box>
      ) : null}
    </>
  )
}
