import { SetupPanel } from '../../../components/setup/SetupPanel/SetupPanel'
import { useTranslation } from '../../../hooks/useTranslation'
import { DifficultyContainer } from '../DifficultyContainer/DifficultyContainer'
import { ScenarioChoiceContainer } from '../ScenarioChoiceContainer/ScenarioChoiceContainer'
import { TownChoiceContainer } from '../TownChoiceContainer/TownChoiceContainer'
import type { ReactNode } from 'react'
import type { AdventureSettingsContainerProps } from './AdventureSettingsContainer.types'

const RANDOM_TOWN = -1

export function AdventureSettingsContainer({
  root,
  library,
  picker,
  screen,
  view,
  actions,
}: AdventureSettingsContainerProps): ReactNode {
  const translate = useTranslation()
  const { locks, towns } = view
  const randomTown = { id: RANDOM_TOWN, name: translate('lobby.randomTown') }

  return (
    <SetupPanel title={translate('lobby.settings')}>
      <ScenarioChoiceContainer
        root={root}
        view={view}
        onChoose={actions.chooseScenario}
      />
      {towns.length > 0 && (
        <TownChoiceContainer
          root={root}
          library={library}
          picker={picker}
          setting="mobile-faction-select"
          title={translate('lobby.town')}
          towns={
            screen.lobby.allowRandomFaction ? [randomTown, ...towns] : towns
          }
          chosen={view.town}
          waiting={view.scenarioBusy}
          busy={screen.requestedTown !== null}
          disabled={locks.town}
          onChoose={actions.chooseTown}
        />
      )}
      <DifficultyContainer
        level={view.difficulty}
        busy={screen.requestedDifficulty !== null}
        disabled={locks.difficulty}
        onChoose={actions.chooseDifficulty}
      />
    </SetupPanel>
  )
}
