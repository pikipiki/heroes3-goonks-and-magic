import { windowOrders } from '../../../browser/engine/game-orders.mjs'
import { townOrders } from '../../../browser/engine/town-orders.mjs'
import { RailHeader } from '../../../components/layout/RailHeader/RailHeader'
import { ForgeCard } from '../../../components/town/ForgeCard/ForgeCard'
import { useLanguage } from '../../../hooks/useLanguage'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import { Box, Button, Stack } from '../../../components/material/components.mjs'
import { blacksmithView } from '../../../utils/blacksmithView'
import type { ReactNode } from 'react'
import type { BlacksmithContainerProps } from './BlacksmithContainer.types'

const TITLE_ID = 'town-service-title'
const PICTURE_WIDTH = 640
const PICTURE_HEIGHT = 480

export function BlacksmithContainer({
  state,
}: BlacksmithContainerProps): ReactNode {
  const { send } = useScreenServices()
  const language = useLanguage()
  const translate = useTranslation()
  const forge = blacksmithView(useSource(state), { language, translate })
  const { machine, purchase, extraUnit } = forge

  return (
    <>
      <RailHeader
        title={translate('forge.title')}
        titleId={TITLE_ID}
        closeLabel={translate('common.close')}
        onClose={() => windowOrders.cancel(send)}
      />
      <Box className="service-art">
        <Box
          component="canvas"
          width={PICTURE_WIDTH}
          height={PICTURE_HEIGHT}
          role="img"
          aria-label={machine}
        />
      </Box>
      <ForgeCard
        machine={machine}
        notes={forge.notes}
        statsTitle={forge.statsTitle}
        stats={forge.stats}
        goldLabel={translate('resource.gold')}
        price={forge.price}
        refusal={forge.refusal}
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
          variant="contained"
          className="primary ui-button"
          data-ui-variant="filled"
          disabled={purchase.disabled}
          onClick={() => windowOrders.confirm(send)}
        >
          {purchase.label}
        </Button>
        {extraUnit ? (
          <Button
            type="button"
            variant="outlined"
            className="ui-button"
            data-ui-variant="tonal"
            disabled={extraUnit.disabled}
            onClick={() => townOrders.buyMachineFleet(send)}
          >
            {extraUnit.label}
          </Button>
        ) : null}
      </Stack>
    </>
  )
}
