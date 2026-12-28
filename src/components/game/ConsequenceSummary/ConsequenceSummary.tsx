import {
  Stack,
  Typography,
  List,
  ListItem,
  ListItemText,
  Alert,
  FormControlLabel,
  Checkbox,
} from '../../../components/material/components.mjs'
import { useGameMessage, Cost, Action } from '../shared.js'
import type { ReactElement } from 'react'
import type { ConsequenceSummaryProps } from './ConsequenceSummary.types'

export function ConsequenceSummary({
  items,
  cost,
  recovered,
  iconURL,
  labels,
  warning,
  acknowledged = false,
  onAcknowledge,
  onConfirm,
  disabled = false,
}: ConsequenceSummaryProps): ReactElement {
  const translate = useGameMessage()

  const acknowledgmentPending =
    disabled || (Boolean(onAcknowledge) && !acknowledged)

  return (
    <Stack data-game-component="consequences" sx={{ gap: 1.5 }}>
      {warning && <Alert severity="warning">{warning}</Alert>}
      <List disablePadding>
        {items.map((entry) => (
          <ListItem key={entry.id} disableGutters>
            <ListItemText primary={entry.label} secondary={entry.description} />
          </ListItem>
        ))}
      </List>
      {cost && (
        <Stack direction="row" sx={{ gap: 1, justifyContent: 'space-between' }}>
          <Typography>{translate('recruitment.cost')}</Typography>
          <Cost cost={cost} iconURL={iconURL} labels={labels} />
        </Stack>
      )}
      {recovered && (
        <Stack direction="row" sx={{ gap: 1, justifyContent: 'space-between' }}>
          <Typography>{translate('gameComponents.recovered')}</Typography>
          <Cost cost={recovered} iconURL={iconURL} labels={labels} />
        </Stack>
      )}
      {onAcknowledge && (
        <FormControlLabel
          control={
            <Checkbox
              checked={acknowledged}
              onChange={(event) => onAcknowledge(event.target.checked)}
            />
          }
          label={translate('gameComponents.iHaveReviewedTheConsequences')}
        />
      )}
      <Action primary onClick={onConfirm} disabled={acknowledgmentPending}>
        {translate('hillFort.confirm')}
      </Action>
    </Stack>
  )
}
