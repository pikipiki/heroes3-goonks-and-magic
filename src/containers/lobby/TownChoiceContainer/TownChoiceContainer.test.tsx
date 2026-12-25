import { act, render, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../../browser/locale-state.mjs'
import { createPictureLibrary } from '../../../browser/picture-library.mjs'
import { useTownPicker } from '../../../hooks/useTownPicker'
import { townPictures } from '../../../utils/townTile'
import { TownChoiceContainer } from './TownChoiceContainer'
import type { ReactNode } from 'react'
import type { PictureLibrary } from '../../../browser/picture-library.types.mjs'

const CASTLE = { id: 0, name: 'Castle', key: 'core:castle' }
const CONFLUX = { id: 8, name: 'Conflux', key: 'core:conflux' }
const TOWNS = [CASTLE, CONFLUX]

interface TownSettingsProps {
  readonly library: PictureLibrary
  readonly chosen?: number
  readonly waiting?: boolean
  readonly disabled?: boolean
  readonly onChoose?: (town: number) => void
}

function TownSettings({
  library,
  chosen = CASTLE.id,
  waiting = false,
  disabled = false,
  onChoose = vi.fn(),
}: TownSettingsProps): ReactNode {
  const picker = useTownPicker(library)

  return ['Your castle', 'Blue player'].map((title) => (
    <TownChoiceContainer
      key={title}
      root={document.body}
      library={library}
      picker={picker}
      setting={title}
      title={title}
      towns={TOWNS}
      chosen={chosen}
      waiting={waiting}
      disabled={disabled}
      onChoose={onChoose}
    />
  ))
}

function cardOf(title: string): HTMLElement {
  return screen.getByRole('region', { name: title })
}

function createSlowLibrary(): {
  readonly library: PictureLibrary
  readonly finish: () => Promise<void>
} {
  const answers: ((isReady: boolean) => void)[] = []

  function decode(): Promise<boolean> {
    return new Promise((resolve) => {
      answers.push(resolve)
    })
  }

  async function finish(): Promise<void> {
    await act(async () => {
      for (const answer of answers.splice(0)) {
        answer(true)
      }
    })
  }

  const library = createPictureLibrary(decode)

  return { library, finish }
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('changes the name and its picture together', async () => {
  const { library, finish } = createSlowLibrary()

  const { rerender } = render(<TownSettings library={library} />)

  expect(cardOf('Your castle')).toHaveTextContent('Choose…')

  library.warm(townPictures([CASTLE]))
  await finish()

  expect(cardOf('Your castle')).toHaveTextContent('Castle')

  rerender(<TownSettings library={library} chosen={CONFLUX.id} />)

  expect(cardOf('Your castle')).not.toHaveTextContent('Conflux')

  library.warm(townPictures([CONFLUX]))
  await finish()

  expect(cardOf('Your castle')).toHaveTextContent('Conflux')
})

it('keeps the shown castle while another map is on its way', async () => {
  const library = createPictureLibrary(async () => true)

  await library.load(townPictures(TOWNS))

  const { rerender } = render(<TownSettings library={library} />)

  rerender(<TownSettings library={library} chosen={CONFLUX.id} waiting />)

  expect(cardOf('Your castle')).toHaveTextContent('Castle')
  expect(cardOf('Your castle')).not.toHaveTextContent('Conflux')
})

it('names the castle at once while the first map is on its way', async () => {
  const library = createPictureLibrary(async () => true)

  await library.load(townPictures(TOWNS))
  render(<TownSettings library={library} waiting />)

  expect(cardOf('Your castle')).toHaveTextContent('Castle')
})

it('returns another castle and keeps the focus on its locked card', async () => {
  const user = userEvent.setup()
  const library = createPictureLibrary(async () => true)
  const onChoose = vi.fn()

  await library.load(townPictures(TOWNS))

  const { rerender } = render(
    <TownSettings library={library} onChoose={onChoose} />,
  )

  await user.click(within(cardOf('Your castle')).getByRole('button'))
  await user.click(await screen.findByRole('button', { name: 'Conflux' }))

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(CONFLUX.id)

  rerender(<TownSettings library={library} chosen={CONFLUX.id} disabled />)

  await waitFor(() => expect(cardOf('Your castle')).toHaveFocus())
})

it('sends nothing for the castle already chosen', async () => {
  const user = userEvent.setup()
  const library = createPictureLibrary(async () => true)
  const onChoose = vi.fn()

  await library.load(townPictures(TOWNS))
  render(<TownSettings library={library} onChoose={onChoose} />)

  await user.click(within(cardOf('Your castle')).getByRole('button'))

  const picker = await screen.findByRole('dialog', { name: 'Your castle' })

  await user.click(within(picker).getByRole('button', { name: /^Castle/u }))
  await waitFor(() => expect(picker).not.toBeInTheDocument())

  expect(onChoose).not.toHaveBeenCalled()
})

it('opens only the last list asked for', async () => {
  const user = userEvent.setup()
  const { library, finish } = createSlowLibrary()

  render(<TownSettings library={library} />)

  await user.click(within(cardOf('Your castle')).getByRole('button'))
  await user.click(within(cardOf('Blue player')).getByRole('button'))

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  await finish()

  expect(
    await screen.findByRole('dialog', { name: 'Blue player' }),
  ).toBeInTheDocument()
  expect(
    screen.queryByRole('dialog', { name: 'Your castle' }),
  ).not.toBeInTheDocument()
})
