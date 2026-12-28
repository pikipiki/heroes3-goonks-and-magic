import { Box } from '../../../components/material/components.mjs'
import { Typography } from '../../../components/material/components.mjs'
import type { ReactElement } from 'react'
import { HeroesClose, QuantityControl } from './controls.js'
import { ResourceCost } from './resources.js'
import type {
  HeroesPanelProps,
  ActionDockProps,
  ScreenShellProps,
  PurchaseSummaryProps,
} from './heroes-kit.types'

export function HeroesPanel({
  children,
  title,
  className = '',
  ornate = false,
  ...props
}: HeroesPanelProps): ReactElement {
  return (
    <Box
      {...props}
      className={'hk-panel ' + (ornate ? 'hk-ornate ' : '') + className}
    >
      {title && (
        <Typography
          component={'h2'}
          variant={'h3'}
          className={'hk-panel-title'}
        >
          {title}
        </Typography>
      )}
      {children}
    </Box>
  )
}

export function ActionDock({ children }: ActionDockProps): ReactElement {
  return (
    <Box component={'footer'} className={'hk-actions'}>
      {children}
    </Box>
  )
}

export function ScreenShell({
  title,
  chrome,
  children,
  actions,
  commands,
  onClose,
}: ScreenShellProps): ReactElement {
  return (
    <Box component={'section'} className={'hk-screen'}>
      <Box component={'main'} className={'hk-screen-content'}>
        {children}
      </Box>
      <Box component={'aside'} className={'hk-command'}>
        {chrome}
        <Box component={'header'} className={'hk-screen-heading'}>
          <Typography component={'h1'} variant={'h2'}>
            {title}
          </Typography>
          {onClose && <HeroesClose onClick={onClose} />}
        </Box>
        <Box component={'div'} className={'hk-command-body'}>
          {commands}
        </Box>
        <ActionDock>{actions}</ActionDock>
      </Box>
    </Box>
  )
}

export function PurchaseSummary({
  available,
  cost,
  quantity,
  iconURL,
  labels,
  onQuantity,
  stockLabel = 'Disponibles',
  priceLabel = 'Prix par unit\xE9',
  quantityLabel = 'Quantit\xE9',
  totalLabel = 'Total',
}: PurchaseSummaryProps): ReactElement {
  return (
    <Box component={'div'} className={'hk-purchase'}>
      <HeroesPanel>
        <Box component={'div'} className={'hk-stock-price'}>
          <Box component={'span'}>
            {stockLabel}
            <Box component={'strong'}>{available}</Box>
          </Box>
          <Box component={'span'}>
            {priceLabel}
            <ResourceCost cost={cost} iconURL={iconURL} labels={labels} />
          </Box>
        </Box>
      </HeroesPanel>
      <HeroesPanel>
        <QuantityControl
          value={quantity}
          onChange={onQuantity}
          max={available}
          label={quantityLabel}
        />
      </HeroesPanel>
      <HeroesPanel>
        <Box component={'div'} className={'hk-total'}>
          {totalLabel}
          <ResourceCost
            cost={Object.fromEntries(
              Object.entries(cost).map(([resource, amount]) => [
                resource,
                amount * quantity,
              ]),
            )}
            iconURL={iconURL}
            labels={labels}
          />
        </Box>
      </HeroesPanel>
    </Box>
  )
}
