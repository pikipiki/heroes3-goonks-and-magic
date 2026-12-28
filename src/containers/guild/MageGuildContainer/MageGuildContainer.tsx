import { windowOrders } from '../../../browser/engine/game-orders.mjs'
import { NativeSurface } from '../../../components/layout/NativeSurface/NativeSurface'
import { RailHeader } from '../../../components/layout/RailHeader/RailHeader'
import { GamePicture } from '../../../components/media/GamePicture/GamePicture'
import { SelectField } from '../../../components/setup/SelectField/SelectField'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import { Box, Button } from '../../../components/material/components.mjs'
import { mageGuildView } from '../../../utils/mageGuildView'
import { SpellShelfContainer } from '../SpellShelfContainer/SpellShelfContainer'
import type { ReactNode } from 'react'
import type { MageGuildContainerProps } from './MageGuildContainer.types'

const TITLE_ID = 'mage-guild-title'

export function MageGuildContainer({
  state,
  actions,
  pictures,
  attachScene,
}: MageGuildContainerProps): ReactNode {
  const { send } = useScreenServices()
  const translate = useTranslation()
  const screen = useSource(state)
  const { guild, level, classic } = screen
  const { levels, shelf } = mageGuildView(screen, pictures.spell)

  return (
    <>
      <RailHeader
        title={translate('mageGuild.title')}
        titleId={TITLE_ID}
        picture={
          <GamePicture
            className="mage-guild-title-art"
            source={pictures.building(guild)}
          />
        }
        closeLabel={translate('common.close')}
        onClose={() => windowOrders.cancel(send)}
      />
      {classic ? (
        <NativeSurface
          className="mage-guild-native-viewport ui-screen-content"
          attach={attachScene}
        />
      ) : (
        <>
          <Box className="mage-guild-level-field" translate="no">
            <SelectField
              label={translate('mageGuild.spellLevel')}
              value={String(level)}
              choices={levels.map((choice) => ({
                value: String(choice),
                label: `${translate('mageGuild.level')} ${choice}`,
              }))}
              onChange={(value) => actions.chooseLevel(Number(value))}
            />
          </Box>
          <Box className="mage-guild-library ui-screen-content">
            <SpellShelfContainer
              shelf={shelf}
              level={level}
              actions={actions}
            />
          </Box>
        </>
      )}
      <Box component="footer" className="ui-action-dock">
        <Button
          type="button"
          className="ui-button"
          data-ui-variant="tonal"
          onClick={({ currentTarget }) => {
            actions.toggleView()
            currentTarget.focus({ preventScroll: true })
          }}
        >
          {translate(
            classic ? 'mageGuild.mobileView' : 'mageGuild.classicView',
          )}
        </Button>
      </Box>
    </>
  )
}
