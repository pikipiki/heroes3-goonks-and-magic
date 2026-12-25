import { render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../../browser/locale-state.mjs'
import { createPictureLibrary } from '../../../browser/picture-library.mjs'
import { useTownPicker } from '../../../hooks/useTownPicker'
import { PlayersContainer } from './PlayersContainer'
import type { ReactNode } from 'react'
import type { PlayersContainerProps } from './PlayersContainer.types'

const LIBRARY = createPictureLibrary(async () => true)
const CASTLE = { id: 0, name: 'Castle', key: 'core:castle' }
const RED_PLAYER = { color: 0, name: 'Red', faction: 0, factions: [CASTLE] }
const BLUE_PLAYER = { color: 1, name: 'Blue', faction: -1, incomePercent: 55 }

type PlayerSettingsProps = Pick<
  PlayersContainerProps,
  'onChooseIncome' | 'onChooseTown' | 'players'
>

function PlayerSettings(props: PlayerSettingsProps): ReactNode {
  return (
    <PlayersContainer
      {...props}
      root={document.body}
      library={LIBRARY}
      picker={useTownPicker(LIBRARY)}
      waiting={false}
      disabled={false}
    />
  )
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('sends the castle and the income of the right player', async () => {
  const user = userEvent.setup()
  const onChooseTown = vi.fn()
  const onChooseIncome = vi.fn()

  render(
    <PlayerSettings
      players={[RED_PLAYER, BLUE_PLAYER]}
      onChooseTown={onChooseTown}
      onChooseIncome={onChooseIncome}
    />,
  )

  const blueIncome = screen.getByRole('radiogroup', { name: 'Income for Blue' })

  expect(within(blueIncome).getByRole('radio', { name: '55 %' })).toBeChecked()

  await user.click(within(blueIncome).getByRole('radio', { name: '70 %' }))

  expect(onChooseIncome).toHaveBeenCalledExactlyOnceWith(1, 70)

  const redTown = screen.getByRole('region', { name: 'Red' })

  await user.click(within(redTown).getByRole('button'))
  await user.click(await screen.findByRole('button', { name: 'Random castle' }))

  expect(onChooseTown).toHaveBeenCalledExactlyOnceWith(0, -1)
})

it('shows nothing before the players are known', () => {
  const { container } = render(
    <PlayerSettings
      players={[]}
      onChooseTown={vi.fn()}
      onChooseIncome={vi.fn()}
    />,
  )

  expect(container).toBeEmptyDOMElement()
})
