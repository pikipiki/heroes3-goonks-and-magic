import {
  gameOrders,
  windowOrders,
} from '../../../browser/engine/game-orders.mjs'
import { ScenarioName } from '../../../components/lobby/ScenarioName/ScenarioName'
import { SetupFooter } from '../../../components/setup/SetupFooter/SetupFooter'
import { SetupHeader } from '../../../components/setup/SetupHeader/SetupHeader'
import { useLanguage } from '../../../hooks/useLanguage'
import { useSource } from '../../../hooks/useSource'
import { useTownPicker } from '../../../hooks/useTownPicker'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import { Box } from '../../../components/material/components.mjs'
import { lobbyMessage } from '../../../utils/lobbyMessage'
import { lobbyView } from '../../../utils/lobbyView'
import { AdventureSettingsContainer } from '../AdventureSettingsContainer/AdventureSettingsContainer'
import { PlayersContainer } from '../PlayersContainer/PlayersContainer'
import { RandomMapContainer } from '../RandomMapContainer/RandomMapContainer'
import { WogRulesContainer } from '../WogRulesContainer/WogRulesContainer'
import type { ReactNode } from 'react'
import type { LobbyContainerProps } from './LobbyContainer.types'

export function LobbyContainer({
  root,
  state,
  library,
  actions,
}: LobbyContainerProps): ReactNode {
  const { send } = useScreenServices()
  const translate = useTranslation()
  const picker = useTownPicker(library)
  const screen = useSource(state)
  const view = lobbyView(screen, useLanguage() === 'fr')
  const { locks, selection } = view
  const message = translate(lobbyMessage(view.progress, screen.failure))

  const mapName = <ScenarioName name={selection} randomMap={view.randomMap} />

  return (
    <>
      <SetupHeader
        eyebrow={translate('setup.game')}
        title={translate('lobby.title')}
        selection={selection ? mapName : translate('lobby.choose')}
        closeLabel={translate('common.close')}
        closeDisabled={locks.leave}
        onClose={() => windowOrders.cancel(send)}
      />
      <Box className="lobby-scroll ui-screen-content">
        <AdventureSettingsContainer
          root={root}
          library={library}
          picker={picker}
          screen={screen}
          view={view}
          actions={actions}
        />
        <Box className="lobby-extra-options">
          <PlayersContainer
            root={root}
            library={library}
            picker={picker}
            players={view.players}
            waiting={view.scenarioBusy}
            disabled={locks.players}
            onChooseTown={actions.choosePlayerTown}
            onChooseIncome={actions.choosePlayerIncome}
          />
          <WogRulesContainer
            rules={view.rules}
            disabled={locks.rules}
            onChoose={actions.chooseRule}
          />
          <RandomMapContainer
            generating={view.generating}
            disabled={locks.generate}
            onGenerate={actions.generateMap}
          />
        </Box>
      </Box>
      <SetupFooter
        status={
          view.progress === 'ready' ? (
            <>
              {mapName}
              {` · ${message}`}
            </>
          ) : (
            message
          )
        }
        startLabel={translate('lobby.start')}
        startDisabled={locks.start}
        onStart={() => gameOrders.startGame(send)}
      />
    </>
  )
}
