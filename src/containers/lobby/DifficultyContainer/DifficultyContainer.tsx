import { difficultyIcon } from '../../../browser/setup-choice-icons.mjs'
import { RadioSetting } from '../../../components/setup/RadioSetting/RadioSetting'
import { useTranslation } from '../../../hooks/useTranslation'
import type { ReactNode } from 'react'
import type {
  DifficultyContainerProps,
  DifficultyTexts,
} from './DifficultyContainer.types'

const LEVELS: readonly DifficultyTexts[] = [
  { name: 'difficulty.easy', help: 'difficulty.easyHelp' },
  { name: 'difficulty.normal', help: 'difficulty.normalHelp' },
  { name: 'difficulty.hard', help: 'difficulty.hardHelp' },
  { name: 'difficulty.expert', help: 'difficulty.expertHelp' },
  { name: 'difficulty.impossible', help: 'difficulty.impossibleHelp' },
]

export function DifficultyContainer({
  level,
  busy = false,
  disabled,
  onChoose,
}: DifficultyContainerProps): ReactNode {
  const translate = useTranslation()
  const chosen = LEVELS[level]

  return (
    <RadioSetting
      name="mobile-difficulty"
      title={translate('difficulty.title')}
      choices={LEVELS.map(({ name }, index) => ({
        value: index,
        label: translate(name),
        icon: difficultyIcon(index),
      }))}
      value={level}
      help={chosen && translate(chosen.help)}
      busy={busy}
      disabled={disabled}
      onChoose={onChoose}
    />
  )
}
