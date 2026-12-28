import { tavernOrders } from '../../../browser/engine/town-orders.mjs'
import { RailHeader } from '../../../components/layout/RailHeader/RailHeader'
import { GamePicture } from '../../../components/media/GamePicture/GamePicture'
import { TavernHeroCard } from '../../../components/town/TavernHeroCard/TavernHeroCard'
import { TavernRumor } from '../../../components/town/TavernRumor/TavernRumor'
import { useLanguage } from '../../../hooks/useLanguage'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import {
  Box,
  Button,
  Stack,
  Typography,
} from '../../../components/material/components.mjs'
import { tavernView } from '../../../utils/tavernView'
import type { ReactNode } from 'react'
import type {
  TavernContainerProps,
  TavernExtrasProps,
} from './TavernContainer.types'

const TITLE_ID = 'mobile-tavern-title'
const GOLD_PICTURE = './web/h3-theme/resource-gold.png'

function TavernExtras({
  entrances,
  rumor,
  pressScene,
  children,
}: TavernExtrasProps): ReactNode {
  const translate = useTranslation()

  if (entrances.length === 0 && !rumor) {
    return children
  }

  return (
    <Stack
      component="footer"
      className="tavern-extras ui-action-dock"
      direction="row"
      spacing={1}
      useFlexGap
    >
      {children}
      {entrances.map(({ name, area }) => (
        <Button
          key={name}
          type="button"
          variant="outlined"
          className="ui-button"
          data-ui-variant="tonal"
          onClick={() => pressScene(area)}
        >
          {translate(`tavern.${name}`)}
        </Button>
      ))}
      {rumor ? (
        <TavernRumor title={translate('tavern.rumor')} rumor={rumor} />
      ) : null}
    </Stack>
  )
}

export function TavernContainer({
  state,
  pressScene,
}: TavernContainerProps): ReactNode {
  const { send } = useScreenServices()
  const language = useLanguage()
  const translate = useTranslation()
  const tavern = tavernView(useSource(state), { language, translate })
  const { price, guests, canRecruit, refusal } = tavern

  return (
    <>
      <RailHeader
        className="tavern-header"
        title={translate('tavern.title')}
        titleId={TITLE_ID}
        closeLabel={translate('common.close')}
        onClose={() => tavernOrders.close(send)}
      >
        {price ? (
          <Box component="span" className="tavern-cost">
            <GamePicture source={GOLD_PICTURE} />
            {price}
          </Box>
        ) : null}
      </RailHeader>
      <Box
        className="tavern-heroes ui-screen-content"
        aria-label={translate('tavern.heroes')}
      >
        {guests.map((guest) => (
          <TavernHeroCard
            key={guest.place}
            guest={guest}
            canRecruit={canRecruit}
            equipmentLabel={translate('tavern.equipment')}
            equipmentOfLabel={translate('tavern.equipmentOf')}
            recruitLabel={translate('tavern.recruit')}
            onInspect={() => tavernOrders.inspectHero(send, guest.place)}
            onRecruit={() =>
              tavernOrders.recruitHero(send, guest.place, guest.heroId)
            }
          />
        ))}
        {guests.length === 0 ? (
          <Typography component="p" variant="body2">
            {translate('tavern.noHero')}
          </Typography>
        ) : null}
      </Box>
      <TavernExtras
        entrances={tavern.entrances}
        rumor={tavern.rumor}
        pressScene={pressScene}
      >
        {refusal ? (
          <Typography
            component="p"
            variant="body2"
            className="tavern-status"
            role="status"
          >
            {refusal}
          </Typography>
        ) : null}
      </TavernExtras>
    </>
  )
}
