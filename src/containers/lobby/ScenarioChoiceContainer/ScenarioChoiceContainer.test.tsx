import { render, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../../browser/engine/state-store.mjs'
import { EMPTY_LOBBY } from '../../../browser/lobby-locks.mjs'
import { localeSession } from '../../../browser/locale-state.mjs'
import { ScenarioPreviewProvider } from '../../../providers/ScenarioPreviewProvider/ScenarioPreviewProvider'
import { lobbyView } from '../../../utils/lobbyView'
import { ScenarioChoiceContainer } from './ScenarioChoiceContainer'
import type { UserEvent } from '@testing-library/user-event'
import type { PropsWithChildren, ReactNode } from 'react'
import type { StateSource } from '../../../browser/engine/state-store.types.mjs'
import type { PreviewState } from '../../../browser/scenario-preview-source.types.mjs'
import type { LobbyView, ScenarioChoice } from '../../../utils/lobbyView.types'

const SCREEN = {
  ...EMPTY_LOBBY,
  lobby: {
    lobbyReady: true,
    selectedMap: 'Dragon Pass',
    maps: [
      {
        index: 0,
        name: 'Dragon Pass',
        path: 'dragon.h3m',
        width: 144,
        height: 144,
        players: 5,
      },
      { index: 1, name: 'River', path: 'river.h3m', width: 36, height: 36 },
      { index: 2, name: 'Old Valley' },
    ],
  },
}

interface RenderedChoice {
  readonly user: UserEvent
  readonly onChoose: (scenario: ScenarioChoice) => void
  readonly show: (next: LobbyView) => void
}

const READY = lobbyView(SCREEN, false)
const TERRAIN = createStateStore<PreviewState>({
  status: 'ready',
  source: 'dragon.webp',
})
const NO_TERRAIN = createStateStore<PreviewState>({ status: 'missing' })

function findPreview(path: string): StateSource<PreviewState> {
  return path === 'dragon.h3m' ? TERRAIN : NO_TERRAIN
}

function Previews({ children }: PropsWithChildren): ReactNode {
  return (
    <ScenarioPreviewProvider previews={findPreview}>
      {children}
    </ScenarioPreviewProvider>
  )
}

function renderChoice(view: LobbyView = READY): RenderedChoice {
  const user = userEvent.setup()
  const onChoose = vi.fn()

  const { rerender } = render(
    <ScenarioChoiceContainer
      root={document.body}
      view={view}
      onChoose={onChoose}
    />,
    { wrapper: Previews },
  )

  function show(next: LobbyView): void {
    rerender(
      <ScenarioChoiceContainer
        root={document.body}
        view={next}
        onChoose={onChoose}
      />,
    )
  }

  return { user, onChoose, show }
}

async function openPicker(user: UserEvent): Promise<HTMLElement> {
  await user.click(screen.getByRole('button', { name: /Browse maps/u }))

  return screen.findByRole('dialog', { name: 'Adventure map' })
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('shows the chosen map with its terrain', async () => {
  renderChoice()

  expect(screen.getByRole('button')).toHaveTextContent('Dragon Pass')
  expect(
    await screen.findByRole('img', { name: 'Map terrain preview' }),
  ).toHaveAttribute('src', 'dragon.webp')
})

it('sends another map and keeps the focus on the locked card', async () => {
  const { user, onChoose, show } = renderChoice()

  const picker = await openPicker(user)

  await user.click(within(picker).getByRole('button', { name: /River/u }))

  expect(onChoose).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ index: 1, name: 'River' }),
  )

  show(lobbyView({ ...SCREEN, requestedScenario: 'River' }, false))

  await waitFor(() =>
    expect(screen.getByRole('region', { name: 'Adventure map' })).toHaveFocus(),
  )

  expect(screen.getByRole('button')).toHaveTextContent('Selecting scenario…')
})

it('sends nothing for the map already chosen', async () => {
  const { user, onChoose } = renderChoice()

  const picker = await openPicker(user)

  await user.click(within(picker).getByRole('button', { name: /Dragon/u }))

  expect(onChoose).not.toHaveBeenCalled()
})

it('keeps the chosen map when the list is closed', async () => {
  const { user, onChoose } = renderChoice()

  const picker = await openPicker(user)

  await user.click(within(picker).getByRole('button', { name: 'Back' }))

  await waitFor(() => expect(picker).not.toBeInTheDocument())

  expect(onChoose).not.toHaveBeenCalled()
})

it('filters the maps, then starts over', async () => {
  const { user } = renderChoice()

  const picker = await openPicker(user)

  expect(within(picker).getByRole('status')).toHaveTextContent('3 maps')

  await user.click(within(picker).getByRole('button', { name: 'Filters' }))
  await user.click(within(picker).getByRole('combobox', { name: 'Size' }))
  await user.click(await screen.findByRole('option', { name: 'XL' }))

  expect(within(picker).getByRole('status')).toHaveTextContent('1 map')

  await user.type(within(picker).getByRole('searchbox'), 'river')

  expect(
    within(picker).getByText('No maps match your filters.'),
  ).toBeInTheDocument()

  await user.click(within(picker).getByRole('button', { name: 'Reset' }))

  expect(within(picker).getByRole('status')).toHaveTextContent('3 maps')
  expect(within(picker).getByRole('button', { name: 'Filters' })).toHaveFocus()
})

it('names the kinds of faction in the current language', async () => {
  localeSession.language = 'fr'

  const { user } = renderChoice()

  await user.click(screen.getByRole('button', { name: /Parcourir/u }))
  await user.click(await screen.findByRole('button', { name: 'Filtres' }))
  await user.click(screen.getByRole('combobox', { name: 'Faction' }))

  expect(
    await screen.findByRole('option', { name: 'Au choix' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('option', { name: 'Imposée' })).toBeInTheDocument()
})

it('waits for the first map', () => {
  renderChoice(lobbyView(EMPTY_LOBBY, false))

  expect(screen.getByRole('button')).toBeDisabled()
  expect(screen.getByRole('button')).toHaveTextContent('Loading scenarios…')
})

it('asks for a map when none is chosen', () => {
  const lobby = { lobbyReady: true, maps: SCREEN.lobby.maps }

  renderChoice(lobbyView({ ...EMPTY_LOBBY, lobby }, false))

  expect(screen.getByRole('button')).toHaveTextContent('Choose a scenario')
})
