import { PanelHeader } from '../../../components/layout/PanelHeader/PanelHeader'
import { HillFortQuote } from '../../../components/town/HillFortQuote/HillFortQuote'
import { HillFortTroop } from '../../../components/town/HillFortTroop/HillFortTroop'
import { ResourcePrices } from '../../../components/town/ResourcePrices/ResourcePrices'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Button,
  Stack,
  Typography,
} from '../../../components/material/components.mjs'
import { hillFortView } from '../../../utils/hillFortView'
import type { ReactNode } from 'react'
import type { HillFortContainerProps } from './HillFortContainer.types'

const TITLE_ID = 'hill-fort-title'
const NO_TOTAL = '—'

export function HillFortContainer({
  state,
  actions,
  pricesOf,
}: HillFortContainerProps): ReactNode {
  const translate = useTranslation()
  const session = useSource(state)
  const { title, help, troops, heading, total, status, ...controls } =
    hillFortView(session, translate)
  const { primary, secondary, closeDisabled } = controls

  function price(cost: readonly number[]): ReactNode {
    return (
      <ResourcePrices
        prices={pricesOf(cost)}
        freeLabel={translate('hillFort.free')}
      />
    )
  }

  return (
    <>
      <PanelHeader
        title={title}
        titleId={TITLE_ID}
        closeLabel={translate('common.close')}
        closeDisabled={closeDisabled}
        onClose={actions.close}
      />
      <Box
        component="section"
        className="hill-fort__roster"
        aria-label={translate('hillFort.army')}
      >
        <Typography component="p" variant="body2">
          {help}
        </Typography>
        {troops.map((troop) => (
          <HillFortTroop
            key={troop.slot}
            troop={troop}
            price={troop.cost ? price(troop.cost) : null}
            onToggle={() => actions.toggleTroop(troop.slot)}
          />
        ))}
      </Box>
      <Box component="aside" className="hill-fort__summary">
        <HillFortQuote
          heading={heading}
          total={total ? price(total) : NO_TOTAL}
          status={status}
        />
        <Stack
          component="footer"
          className="ui-action-dock"
          direction="row"
          spacing={1}
          useFlexGap
        >
          <Button
            type="button"
            variant="outlined"
            disabled={secondary.disabled}
            onClick={session.confirming ? actions.cancel : actions.toggleAll}
          >
            {secondary.label}
          </Button>
          <Button
            type="button"
            variant="contained"
            className="primary"
            disabled={primary.disabled}
            onClick={actions.upgrade}
          >
            {primary.label}
          </Button>
        </Stack>
      </Box>
    </>
  )
}
