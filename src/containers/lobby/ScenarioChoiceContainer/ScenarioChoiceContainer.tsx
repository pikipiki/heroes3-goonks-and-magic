import { useRef, useState } from 'react'
import { ScenarioName } from '../../../components/lobby/ScenarioName/ScenarioName'
import { ScenarioPicture } from '../../../components/lobby/ScenarioPicture/ScenarioPicture'
import { SetupChoiceCard } from '../../../components/setup/SetupChoiceCard/SetupChoiceCard'
import { useScenarioPreview } from '../../../hooks/useScenarioPreview'
import { useTranslation } from '../../../hooks/useTranslation'
import { ScenarioPickerContainer } from '../ScenarioPickerContainer/ScenarioPickerContainer'
import type { ReactNode } from 'react'
import type { ScenarioChoice } from '../../../utils/lobbyView.types'
import type { ScenarioChoiceContainerProps } from './ScenarioChoiceContainer.types'

export function ScenarioChoiceContainer({
  root,
  view,
  onChoose,
}: ScenarioChoiceContainerProps): ReactNode {
  const { scenario, scenarioName, scenarioDetails, scenarioBusy, locks } = view
  const [open, setOpen] = useState(false)
  const card = useRef<HTMLElement>(null)
  const translate = useTranslation()
  const { preview, description } = useScenarioPreview(scenario?.path)
  const busyMessage = translate(
    scenarioName ? 'setup.selecting' : 'setup.loadingScenarios',
  )

  function choose(wanted: ScenarioChoice): void {
    setOpen(false)

    if (wanted.index !== scenario?.index) {
      onChoose(wanted)
    }
  }

  function keepFocusOnCard(): void {
    if (locks.scenario) {
      card.current?.focus({ preventScroll: true })
    }
  }

  return (
    <>
      <SetupChoiceCard
        name="mobile-map-select"
        cardRef={card}
        title={translate('scenarios.title')}
        summary={scenarioDetails || translate('scenarios.selected')}
        choice={
          scenarioName ? (
            <ScenarioName name={scenarioName} randomMap={view.randomMap} />
          ) : (
            translate('scenarios.choose')
          )
        }
        busyMessage={scenarioBusy ? busyMessage : null}
        hint={translate(scenarioBusy ? 'setup.wait' : 'scenarios.browse')}
        picture={
          <ScenarioPicture emblem preview={preview} description={description} />
        }
        disabled={locks.scenario || view.scenarios.length === 0}
        onOpen={() => setOpen(true)}
      />
      <ScenarioPickerContainer
        root={root}
        open={open && !locks.scenario}
        scenarios={view.scenarios}
        onChoose={choose}
        onClose={() => setOpen(false)}
        onClosed={keepFocusOnCard}
      />
    </>
  )
}
