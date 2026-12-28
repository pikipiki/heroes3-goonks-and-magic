import { Fragment } from 'react'
import { FULL_INCOME } from '../../../browser/lobby-player-choices.mjs'
import { PlayersPanel } from '../../../components/lobby/PlayersPanel/PlayersPanel'
import { RadioSetting } from '../../../components/setup/RadioSetting/RadioSetting'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box } from '../../../components/material/components.mjs'
import { TownChoiceContainer } from '../TownChoiceContainer/TownChoiceContainer'
import type { ReactNode } from 'react'
import type { RadioChoice } from '../../../components/setup/RadioChoices/RadioChoices.types'
import type { PlayersContainerProps } from './PlayersContainer.types'

const RANDOM_TOWN = -1
const REDUCED_INCOMES = [85, 70]
const GOLD_PICTURE = './web/h3-theme/resource-gold.png'

function incomeChoices(current: number): readonly RadioChoice[] {
  const differentIncomes = new Set([FULL_INCOME, ...REDUCED_INCOMES, current])
  const incomes = [...differentIncomes]

  return incomes.map((income) => ({
    value: income,
    label: `${income} %`,
    icon: GOLD_PICTURE,
  }))
}

export function PlayersContainer({
  root,
  library,
  picker,
  players,
  waiting,
  disabled,
  onChooseTown,
  onChooseIncome,
}: PlayersContainerProps): ReactNode {
  const translate = useTranslation()
  const randomTown = { id: RANDOM_TOWN, name: translate('players.randomTown') }

  if (players.length === 0) {
    return null
  }

  return (
    <PlayersPanel
      title={translate('players.title')}
      count={players.length}
      help={translate('players.help')}
    >
      {players.map(({ color, name, faction, factions = [], incomePercent }) => (
        <Fragment key={color}>
          <TownChoiceContainer
            root={root}
            library={library}
            picker={picker}
            setting={`player-${color}`}
            title={name}
            badge={
              <Box
                component="i"
                className="lobby-player-colour"
                data-player-colour={color}
                aria-hidden
              />
            }
            towns={[randomTown, ...factions]}
            chosen={faction}
            waiting={waiting}
            disabled={disabled}
            onChoose={(town) => onChooseTown(color, town)}
          />
          <RadioSetting
            name={`income-${color}`}
            title={`${translate('players.income')} ${name}`}
            choices={incomeChoices(incomePercent ?? FULL_INCOME)}
            value={incomePercent ?? FULL_INCOME}
            disabled={disabled}
            onChoose={(income) => onChooseIncome(color, income)}
          />
        </Fragment>
      ))}
    </PlayersPanel>
  )
}
