import { ExchangeRouteLine } from '../../components/hero/ExchangeRouteLine/ExchangeRouteLine'
import { ExchangeSummaryStatus } from '../../components/hero/ExchangeSummaryStatus/ExchangeSummaryStatus'
import { renderScreen } from '../../ui/runtime.mjs'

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
