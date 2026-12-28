import { useState } from 'react'
import { marketOrders } from '../../../browser/engine/town-orders.mjs'
import { RailHeader } from '../../../components/layout/RailHeader/RailHeader'
import { LoanForm } from '../../../components/market/LoanForm/LoanForm'
import { useLanguage } from '../../../hooks/useLanguage'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import { loanBankView } from '../../../utils/loanBankView'
import type { ReactNode } from 'react'
import type { LoanDraft } from '../../../utils/loanBankView.types'
import type { LoanBankContainerProps } from './LoanBankContainer.types'

const FIRST_DRAFT: LoanDraft = { resource: '', amount: '1' }

export function LoanBankContainer({
  titleId,
  market,
  bank,
  onReturn,
}: LoanBankContainerProps): ReactNode {
  const { send } = useScreenServices()
  const translate = useTranslation()
  const [draft, setDraft] = useState(FIRST_DRAFT)
  const view = loanBankView(market, bank, draft, useLanguage())
  const canBorrow = market.turn && view.repayment !== ''

  function borrow(): void {
    marketOrders.borrow(send, Number(view.resource), Number(draft.amount))
  }

  return (
    <>
      <RailHeader
        className="market-header"
        title={translate('loanBank.title')}
        titleId={titleId}
        closeLabel={translate('common.close')}
        onClose={() => marketOrders.close(send)}
      />
      <Box component="section" className="loan-bank__body">
        <Typography component="p" variant="body2">
          {translate('loanBank.terms')}
        </Typography>
        {view.debt ? (
          <Typography component="p" variant="body2" role="status">
            {`${translate('loanBank.debt')} ${view.debt}`}
          </Typography>
        ) : (
          <LoanForm
            resourceLabel={translate('loanBank.resource')}
            amountLabel={translate('loanBank.amount')}
            submitLabel={translate('loanBank.borrow')}
            choices={view.choices}
            resource={view.resource}
            amount={draft.amount}
            limit={view.limit}
            repayment={
              view.repayment &&
              `${translate('loanBank.total')} ${view.repayment}`
            }
            disabled={!canBorrow}
            onResource={(resource) => setDraft({ ...draft, resource })}
            onAmount={(amount) => setDraft({ ...draft, amount })}
            onSubmit={borrow}
          />
        )}
      </Box>
      <Box component="footer" className="market-view-actions ui-action-dock">
        <Button
          type="button"
          className="ui-button"
          data-ui-variant="tonal"
          onClick={onReturn}
        >
          {translate('loanBank.market')}
        </Button>
      </Box>
    </>
  )
}
