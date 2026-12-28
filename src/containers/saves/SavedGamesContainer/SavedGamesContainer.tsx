import { useState } from 'react'
import {
  gameOrders,
  windowOrders,
} from '../../../browser/engine/game-orders.mjs'
import { SetupFooter } from '../../../components/setup/SetupFooter/SetupFooter'
import { SetupHeader } from '../../../components/setup/SetupHeader/SetupHeader'
import { SetupPanel } from '../../../components/setup/SetupPanel/SetupPanel'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { useScreenServices } from '../../../providers/ScreenServicesProvider/ScreenServicesProvider'
import { Box } from '../../../components/material/components.mjs'
import { savedGamesView } from '../../../utils/savedGamesView'
import { AutosaveDeletionContainer } from '../AutosaveDeletionContainer/AutosaveDeletionContainer'
import { SaveChoiceContainer } from '../SaveChoiceContainer/SaveChoiceContainer'
import type { ReactNode } from 'react'
import type { MessageKey } from '../../../i18n/messages'
import type { SavesProgress } from '../../../utils/savedGamesView.types'
import type { SavedGamesContainerProps } from './SavedGamesContainer.types'

const PROGRESS_MESSAGES: Readonly<Record<SavesProgress, MessageKey>> = {
  loading: 'setup.loadingScenarios',
  selecting: 'setup.selectingScenario',
  empty: 'saves.choose',
  deleting: 'setup.applying',
  ready: 'setup.ready',
}

export function SavedGamesContainer({
  root,
  state,
  actions,
}: SavedGamesContainerProps): ReactNode {
  const [deleting, setDeleting] = useState(false)
  const { send } = useScreenServices()
  const translate = useTranslation()
  const view = savedGamesView(useSource(state), deleting)
  const { selectedName, progress } = view
  const gameName = selectedName && <bdi translate="no">{selectedName}</bdi>
  const message = translate(PROGRESS_MESSAGES[progress])

  return (
    <>
      <SetupHeader
        eyebrow={translate('setup.game')}
        title={translate('saves.resume')}
        selection={gameName || translate('saves.choose')}
        closeLabel={translate('common.close')}
        closeDisabled={deleting}
        onClose={() => windowOrders.cancel(send)}
      />
      <Box className="lobby-scroll ui-screen-content">
        <SetupPanel title={translate('saves.title')}>
          <SaveChoiceContainer
            root={root}
            view={view}
            onChoose={actions.choose}
          />
        </SetupPanel>
      </Box>
      <SetupFooter
        status={
          progress === 'ready' ? (
            <>
              {gameName}
              {` · ${message}`}
            </>
          ) : (
            message
          )
        }
        startLabel={translate('saves.load')}
        startDisabled={progress !== 'ready'}
        onStart={() => gameOrders.startGame(send)}
      >
        <AutosaveDeletionContainer
          root={root}
          available={view.autosaveSelected}
          deleting={deleting}
          onDelete={actions.deleteAutosave}
          onDeleting={setDeleting}
        />
      </SetupFooter>
    </>
  )
}
