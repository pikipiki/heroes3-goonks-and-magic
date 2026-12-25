import { ScenarioPicker } from '../../../components/lobby/ScenarioPicker/ScenarioPicker'
import { useScenarioSearch } from '../../../hooks/useScenarioSearch'
import { useTranslation } from '../../../hooks/useTranslation'
import { ScenarioTileContainer } from '../ScenarioTileContainer/ScenarioTileContainer'
import type { ReactNode } from 'react'
import type { LabelledFilter } from '../../../components/lobby/ScenarioFilters/ScenarioFilters.types'
import type { SelectChoice } from '../../../components/setup/SelectField/SelectField.types'
import type { Translate } from '../../../utils/mithrilView.types'
import type { FilterField } from '../../../utils/scenarioFilters.types'
import type { ScenarioPickerContainerProps } from './ScenarioPickerContainer.types'

function factionLabel(translate: Translate, choice: string): string {
  return translate(choice === 'fixed' ? 'filters.fixed' : 'filters.choice')
}

function labelled(
  translate: Translate,
  { name, value, choices }: FilterField,
): LabelledFilter {
  const named: readonly SelectChoice[] = choices.map((choice) => ({
    value: choice,
    label: name === 'faction' ? factionLabel(translate, choice) : choice,
  }))
  const label = translate(`filters.${name}`)
  const allChoices = [{ value: '', label: translate('filters.any') }, ...named]

  return {
    name,
    value,
    label,
    choices: allChoices,
  }
}

export function ScenarioPickerContainer({
  root,
  open,
  scenarios,
  onChoose,
  onClose,
  onClosed,
}: ScenarioPickerContainerProps): ReactNode {
  const translate = useTranslation()
  const { query, fields, matches, filtersOpen, ...actions } =
    useScenarioSearch(scenarios)
  const active = fields.filter(({ value }) => value).length
  const found = matches.length

  return (
    <ScenarioPicker
      open={open}
      container={root}
      labels={{
        title: translate('scenarios.title'),
        close: translate('common.close'),
        back: translate('common.back'),
      }}
      search={{
        label: translate('picker.search'),
        field: translate('picker.searchField'),
        hint: translate('picker.searchHint'),
        value: query,
        onChange: actions.search,
      }}
      filters={{
        title: `${translate('filters.title')}${active ? ` (${active})` : ''}`,
        fields: fields.map((field) => labelled(translate, field)),
        count: `${found} ${translate(found === 1 ? 'scenarios.one' : 'scenarios.many')}`,
        resetLabel: translate('filters.reset'),
        resettable: active > 0 || query.trim() !== '',
        open: filtersOpen,
        onToggle: actions.toggleFilters,
        onFilter: actions.filter,
        onReset: actions.reset,
      }}
      emptyMessage={found === 0 ? translate('filters.empty') : null}
      onClose={onClose}
      onClosed={onClosed}
    >
      {matches.map((scenario) => (
        <ScenarioTileContainer
          key={scenario.index}
          scenario={scenario}
          onChoose={onChoose}
        />
      ))}
    </ScenarioPicker>
  )
}
