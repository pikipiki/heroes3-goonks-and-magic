import { windowOrders } from '../../../browser/engine/game-orders.mjs'
import { KingdomRankings } from '../../../components/guild/KingdomRankings/KingdomRankings'
import { RailHeader } from '../../../components/layout/RailHeader/RailHeader'
import { VerticalTabs } from '../../../components/navigation/VerticalTabs/VerticalTabs'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import { Box, Typography } from '../../../ui/components.mjs'
import { guildRankings } from '../../../utils/thievesGuildView'
import { KingdomDetailsContainer } from '../KingdomDetailsContainer/KingdomDetailsContainer'
import { KingdomRadarContainer } from '../KingdomRadarContainer/KingdomRadarContainer'
import type { ReactNode } from 'react'
import type { GuildViewName } from '../../../browser/thieves-guild-view.mjs'
import type {
  GuildSectionProps,
  ThievesGuildContainerProps,
} from './ThievesGuildContainer.types'

const TITLE_ID = 'town-service-title'
const VIEWS: readonly GuildViewName[] = ['rankings', 'intelligence', 'radar']

const SECTION_CLASSES: Readonly<Record<GuildViewName, string>> = {
  rankings: 'guild-rankings',
  intelligence: 'guild-details',
  radar: 'guild-radar',
}

function GuildSection({
  screen,
  actions,
  drawRadar,
}: GuildSectionProps): ReactNode {
  const translate = useTranslation()

  if (screen.view === 'intelligence') {
    return <KingdomDetailsContainer screen={screen} actions={actions} />
  }

  if (screen.view === 'radar') {
    return (
      <KingdomRadarContainer
        screen={screen}
        actions={actions}
        drawRadar={drawRadar}
      />
    )
  }

  return (
    <KingdomRankings
      rankings={guildRankings(screen.guild, translate)}
      label={translate('thievesGuild.kingdomRankings')}
      heading={translate('thievesGuild.kingdoms')}
      unknownLabel={translate('thievesGuild.unknown')}
    />
  )
}

export function ThievesGuildContainer({
  state,
  actions,
  drawRadar,
}: ThievesGuildContainerProps): ReactNode {
  const { send } = useScreenServices()
  const translate = useTranslation()
  const screen = useSource(state)
  const { view } = screen

  function selectGuildView(_event: unknown, chosen: GuildViewName): void {
    actions.chooseView(chosen)
  }

  return (
    <>
      <RailHeader
        title={translate('thievesGuild.title')}
        titleId={TITLE_ID}
        closeLabel={translate('common.close')}
        onClose={() => windowOrders.confirm(send)}
      />
      <VerticalTabs<GuildViewName>
        className="guild-view-tabs"
        orientation="responsive"
        label={translate('thievesGuild.views')}
        value={view}
        onChange={selectGuildView}
        items={VIEWS.map((name) => ({
          value: name,
          label: translate(`thievesGuild.${name}`),
          id: `guild-tab-${name}`,
          controls: `guild-${name}`,
        }))}
      />
      <Box className="guild-workspace" translate="no">
        <Box
          component="section"
          key={view}
          id={`guild-${view}`}
          className={SECTION_CLASSES[view]}
          role="tabpanel"
          aria-labelledby={`guild-tab-${view}`}
        >
          <GuildSection
            screen={screen}
            actions={actions}
            drawRadar={drawRadar}
          />
        </Box>
      </Box>
      <Box component="footer" className="ui-action-dock">
        <Typography
          component="p"
          variant="body2"
          className="guild-help"
          translate="no"
        >
          {translate('thievesGuild.help')}
        </Typography>
      </Box>
    </>
  )
}
