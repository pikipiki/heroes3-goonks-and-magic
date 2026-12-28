import { CreaturePortrait } from '../../components/creature/CreaturePortrait/CreaturePortrait'
import { PanelHeader } from '../../components/layout/PanelHeader/PanelHeader'
import { ResourcePrices } from '../../components/town/ResourcePrices/ResourcePrices'
import { useSource } from '../../hooks/useSource'
import { useTranslation } from '../../hooks/useTranslation'
import {
  Box,
  Button,
  Paper,
  Typography,
} from '../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type {
  ArmyUpgradeOfferProps,
  ArmyUpgradePageProps,
} from './ArmyUpgradePage.types'

const TITLE_ID = 'army-upgrades-title'
const CLOSE_ATTRIBUTES = {
  'data-army-upgrade-close': true,
  'data-mui-component': 'IconButton',
}
const EMPTY_PRICE_MARK = '—'

function ArmyUpgradeOffer({
  offer,
  paintCanvas,
}: ArmyUpgradeOfferProps): ReactNode {
  const { fromName, name, count, portrait } = offer
  const currentLabel = `${fromName} × ${count}`
  const upgradedLabel = `→ ${name} × ${count}`

  return (
    <Paper component="article" variant="outlined" className="army-upgrade-unit">
      {portrait !== undefined && (
        <CreaturePortrait portrait={portrait} paintCanvas={paintCanvas} />
      )}
      <Box>
        <Box component="span">{currentLabel}</Box>
        <Box component="strong">{upgradedLabel}</Box>
      </Box>
    </Paper>
  )
}

export function ArmyUpgradePage({
  state,
  actions,
  paintCanvas,
}: ArmyUpgradePageProps): ReactNode {
  const translate = useTranslation()
  const { rows, prices, status, unavailable, pending, canConfirm } =
    useSource(state)
  const statusLine = (
    <Typography component="p" variant="body2" role="status">
      {status}
    </Typography>
  )

  return (
    <>
      <PanelHeader
        title={translate('heroArmy.upgradeAll')}
        titleId={TITLE_ID}
        closeLabel={translate('common.close')}
        closeDisabled={pending}
        closeClassName="ui-icon-button ui-header-close-control"
        closeAttributes={CLOSE_ATTRIBUTES}
        onClose={actions.close}
      />
      <Box className="progression-scroll">
        {unavailable ? (
          statusLine
        ) : (
          <>
            <Typography component="p" variant="body2">
              {translate('armyUpgrade.description')}
            </Typography>
            {rows.map((entry) => (
              <ArmyUpgradeOffer
                key={entry.key}
                offer={entry}
                paintCanvas={paintCanvas}
              />
            ))}
            <Box className="army-upgrade-cost">
              <Box component="strong">{translate('armyUpgrade.totalCost')}</Box>
              <ResourcePrices prices={prices} freeLabel={EMPTY_PRICE_MARK} />
            </Box>
          </>
        )}
      </Box>
      <Box component="footer" className="ui-action-dock" data-ui-actions>
        {!unavailable && (
          <>
            {statusLine}
            <Button
              type="button"
              variant="contained"
              className="primary ui-button"
              data-ui-variant="filled"
              data-mui-component="Button"
              data-army-upgrade-confirm
              disabled={!canConfirm}
              onClick={actions.confirm}
            >
              {translate('armyUpgrade.confirm')}
            </Button>
            <Button
              type="button"
              variant="outlined"
              className="ui-button"
              data-ui-variant="tonal"
              data-mui-component="Button"
              data-army-upgrade-cancel
              disabled={pending}
              onClick={actions.close}
            >
              {translate('common.cancel')}
            </Button>
          </>
        )}
      </Box>
    </>
  )
}
