import { marketTradeSelection } from '../../../browser/market-trade-selection.mts'
import { marketQuantityDisabled } from '../../../browser/market-quantity-disabled.mts'
import { marketExchangeDisabled } from '../../../browser/market-exchange-disabled.mts'
import { marketTradeOptions } from '../../../browser/market-trade-options.mts'
import { useState } from 'react'
import {
  Box,
  Stack,
  Typography,
  Alert,
} from '../../../components/material/components.mjs'
import { HeroesPanel, QuantityControl, ConfirmDialog } from '../heroes-kit.mts'
import { useGameMessage, Cost, Action, SelectField } from '../shared.js'
import type { ReactElement } from 'react'
import type {
  MarketTradePanelProps,
  TradeQuotePanelProps,
  TradeConfirmationProps,
} from './MarketTradePanel.types'
import type { ServiceKey, TradeSelection } from '../services.types'

function TradeQuotePanel({
  quote,
  iconURL,
  labels,
}: TradeQuotePanelProps): ReactElement {
  const translate = useGameMessage()

  return (
    <HeroesPanel>
      <Stack sx={{ gap: 1 }}>
        <Stack
          direction="row"
          sx={{ gap: 2, alignItems: 'center', flexWrap: 'wrap' }}
        >
          <Cost cost={quote.giveCost} iconURL={iconURL} labels={labels} />
          <Typography
            component="span"
            aria-label={translate('gameComponents.for')}
          >
            →
          </Typography>
          <Cost cost={quote.receiveCost} iconURL={iconURL} labels={labels} />
        </Stack>
        {quote.reason && <Alert severity="warning">{quote.reason}</Alert>}
      </Stack>
    </HeroesPanel>
  )
}

function TradeConfirmation({
  open,
  onClose,
  onConfirm,
  quote,
  iconURL,
  labels,
}: TradeConfirmationProps): ReactElement {
  const translate = useGameMessage()

  return (
    <ConfirmDialog
      open={open}
      title={translate('exchange.confirmExchange')}
      onClose={onClose}
      onConfirm={onConfirm}
      cancelLabel={translate('exchange.cancelFinish')}
      confirmLabel={translate('market.exchange')}
    >
      <Stack sx={{ gap: 1 }}>
        <Cost cost={quote?.giveCost} iconURL={iconURL} labels={labels} />
        <Cost cost={quote?.receiveCost} iconURL={iconURL} labels={labels} />
      </Stack>
    </ConfirmDialog>
  )
}

export function MarketTradePanel({
  resources,
  value,
  onChange,
  quote,
  iconURL,
  labels,
  max: maximum = 1,
  onTrade,
  busy = false,
}: MarketTradePanelProps): ReactElement {
  const translate = useGameMessage()
  const [confirm, setConfirm] = useState(false)

  function updateSelection<Field extends keyof TradeSelection>(
    field: Field,
    next: TradeSelection[Field],
  ): void {
    onChange?.(marketTradeSelection(value, field, next))
  }

  function options(
    opposite: ServiceKey,
  ): ReturnType<typeof marketTradeOptions> {
    return marketTradeOptions(resources, opposite, ' \xB7 ')
  }

  return (
    <Stack data-game-component="trade" sx={{ gap: 2 }}>
      <Box className="gx-form-grid">
        <SelectField
          label={translate('gameComponents.youGive')}
          value={value.give}
          options={options(value.receive)}
          disabled={busy}
          onChange={(resourceId) => updateSelection('give', resourceId)}
        />
        <SelectField
          label={translate('gameComponents.youReceive')}
          value={value.receive}
          options={options(value.give)}
          disabled={busy}
          onChange={(resourceId) => updateSelection('receive', resourceId)}
        />
      </Box>
      <QuantityControl
        value={value.amount}
        onChange={(amount) => updateSelection('amount', amount)}
        max={maximum}
        label={translate('warMachine.quantity')}
        disabled={marketQuantityDisabled(busy, Boolean(onChange))}
      />
      {quote && (
        <TradeQuotePanel quote={quote} iconURL={iconURL} labels={labels} />
      )}
      <Action
        primary
        onClick={() => setConfirm(true)}
        disabled={marketExchangeDisabled(
          Boolean(onTrade),
          busy,
          quote?.canTrade,
          value.give,
          value.receive,
        )}
      >
        {translate('market.exchange')}
      </Action>
      <TradeConfirmation
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false)
          onTrade?.(value)
        }}
        quote={quote}
        iconURL={iconURL}
        labels={labels}
      />
    </Stack>
  )
}
