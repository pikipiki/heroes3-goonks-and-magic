import { upgradeConfirmationDisabled } from '../../../browser/upgrade-confirmation-disabled.mts'
import { useState } from 'react'
import {
  Stack,
  Typography,
  Alert,
} from '../../../components/material/components.mjs'
import { HeroesPanel, ConfirmDialog } from '../heroes-kit.mts'
import { useGameMessage, Cost, Empty, Action } from '../shared.js'
import type { ReactElement } from 'react'
import type { UpgradeQuoteProps } from './UpgradeQuote.types'

export function UpgradeQuote({
  rows,
  totalCost,
  iconURL,
  labels,
  onConfirm,
  canUpgrade,
  reason,
}: UpgradeQuoteProps): ReactElement {
  const translate = useGameMessage(),
    [confirm, setConfirm] = useState(false)

  return (
    <Stack data-game-component="upgrade" sx={{ gap: 1.5 }}>
      {rows.length ? (
        rows.map((quoteRow) => (
          <HeroesPanel key={quoteRow.id}>
            <Stack sx={{ gap: 1 }}>
              <Typography>
                {quoteRow.count} × {quoteRow.from} → {quoteRow.to}
              </Typography>
              <Cost cost={quoteRow.cost} iconURL={iconURL} labels={labels} />
              {quoteRow.reason && (
                <Typography variant="body2">{quoteRow.reason}</Typography>
              )}
            </Stack>
          </HeroesPanel>
        ))
      ) : (
        <Empty />
      )}
      {reason && <Alert severity="warning">{reason}</Alert>}
      <Stack direction="row" sx={{ gap: 1, justifyContent: 'space-between' }}>
        <Typography>{translate('recruitment.total')}</Typography>
        <Cost cost={totalCost} iconURL={iconURL} labels={labels} />
      </Stack>
      <Action
        primary
        onClick={() => setConfirm(true)}
        disabled={upgradeConfirmationDisabled(
          Boolean(onConfirm),
          Boolean(canUpgrade),
          rows.length,
        )}
      >
        {translate('heroArmy.upgradeAll')}
      </Action>
      <ConfirmDialog
        open={confirm}
        title={translate('hillFort.confirmTitle')}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false)
          onConfirm?.()
        }}
        cancelLabel={translate('exchange.cancelFinish')}
        confirmLabel={translate('hillFort.confirm')}
      >
        <Cost cost={totalCost} iconURL={iconURL} labels={labels} />
      </ConfirmDialog>
    </Stack>
  )
}
