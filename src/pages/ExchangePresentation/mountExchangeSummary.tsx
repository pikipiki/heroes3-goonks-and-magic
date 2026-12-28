import { ExchangeToolbar } from '../../components/exchange/ExchangeToolbar/ExchangeToolbar'
import { ExchangeRouteLine } from '../../components/hero/ExchangeRouteLine/ExchangeRouteLine'
import { ExchangeSummaryStatus } from '../../components/hero/ExchangeSummaryStatus/ExchangeSummaryStatus'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { ExchangeToolbarProps } from '../../components/exchange/ExchangeToolbar/ExchangeToolbar.types'
import type { ExchangeSummaryView } from '../../browser/exchange-summary-view.types.mjs'

export function showExchangeSummary(
  host: Element,
  { titleLabel, descriptionLabel, route, statusLabel }: ExchangeSummaryView,
): void {
  const routeLine = route ? <ExchangeRouteLine {...route} /> : null
  renderScreen(
    host,
    <ExchangeSummaryStatus
      titleLabel={titleLabel}
      descriptionLabel={descriptionLabel}
      route={routeLine}
      statusLabel={statusLabel}
    />,
  )
}

export function showExchangeToolbar(
  host: Element,
  props: ExchangeToolbarProps,
): void {
  renderScreen(host, <ExchangeToolbar {...props} />)
}
