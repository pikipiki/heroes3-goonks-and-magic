import { it, expect, vi, afterEach } from 'vitest'
import { screen, within } from 'storybook/test'
import {
  createProgressionChoices,
  paintProgressionArtifacts,
} from '../../web/progression-choices.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { setLanguage } from '../../web/i18n.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { editUnrelatedField, playerControls } from './mobile-user-fixtures.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.replaceChildren()
  delete window.goonkArtifactAtlas
  delete window.goonkArtifactIds
})

const sampleProgressionState = {
  mode: 'dialog',
  windowToken: 5,
  dialogPresentation: {
    progression: 'smith',
    queryId: 9,
    visitedObject: 'Master Smith & <Co>',
    title: 'Fallback',
    lines: ['Rule 1', 'or', 'Rule 2'],
    choices: [
      {
        label: 'Family A\nUpgrade +1',
        familyId: 1,
        familyName: 'Alpha',
        icon: 4,
        selectable: true,
        selected: true,
      },
      {
        label: 'Family B\nUpgrade +2',
        familyId: 2,
        familyName: undefined,
        icon: 5,
        selectable: true,
        selected: false,
      },
      {
        label: 'Family B\nLocked',
        familyId: 2,
        familyName: undefined,
        selectable: false,
        selected: false,
      },
    ],
  },
}

const page = () => screen.queryByRole('dialog')

const title = () => within(page()).getByRole('heading').textContent

const offer = (name) => within(page()).queryByRole('button', { name })

const familyField = () =>
  within(page()).getByRole('combobox', {
    name: /^(?:Goonk family|Famille de Goonks)/u,
  })

function mountChoices(command) {
  const root = document.createElement('div')

  document.body.append(root)

  const progression = createProgressionChoices({ root, command })

  return { root, progression, player: playerControls(root) }
}

it('uses the commander career title and native dialog commands without purchase controls', async () => {
  localeSession.language = 'en'

  const command = vi.fn()
  const { progression, player } = mountChoices(command)

  expect(
    progression.update({
      mode: 'dialog',
      windowToken: 5,
      dialogPresentation: {
        progression: 'commander-career',
        queryId: 7,
        title: 'Commander career',
        visitedObject: 'Peasants',
        lines: ['Choose a specialization for your commander.'],
        choices: [
          {
            label: 'Fighter',
            selectable: true,
            selected: true,
            career: {
              role: 1,
              stats: [{ key: 'defense', amount: -30 }],
              growth: ['damage'],
            },
          },
        ],
      },
    }),
  ).toBe(true)
  expect(title()).toBe('Commander career')
  expect(screen.queryByText('Rules and price')).toBeNull()
  expect(offer(/^Fighter/u).textContent).toContain('Defense -30%')
  expect(offer(/^Fighter/u).textContent).toContain(
    'Improves with kills · Damage',
  )

  setLanguage('fr')

  expect(title()).toBe('Carrière du commandant')
  expect(offer(/Combattant/u).textContent).toContain('Défense -30 %')

  setLanguage('en')

  expect(screen.getByText('Fighter', { selector: 'p' })).toBeTruthy()

  await player.press('Confirm specialization')

  expect(command).toHaveBeenLastCalledWith(99, 0, 7)

  await player.press(/^Close/u)

  expect(command).toHaveBeenLastCalledWith(100, 0, 7)
})

it('renders progression choices, handles families, selection, confirm, cancel and artifact icons', async () => {
  const commands = []
  const { progression, player } = mountChoices((...args) => commands.push(args))

  expect(progression.update({ mode: 'map' })).toBe(false)
  expect(page()).toBeNull()
  expect(progression.paint()).toBe(false)

  const state = sampleProgressionState

  localeSession.language = 'fr'

  expect(progression.update(state)).toBe(true)
  expect(progression.paint()).toBe(true)

  const panel = page()

  expect(offer(/^Upgrade \+1/u)).not.toBeNull()
  expect(offer(/^Upgrade \+2/u)).toBeNull()

  const drawImage = vi.fn()

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
  })
  window.goonkArtifactAtlas = { width: 768, height: 768 }
  window.goonkArtifactIds = new Map([[4, 10]])
  paintProgressionArtifacts(panel)
  paintProgressionArtifacts(panel)

  expect(drawImage).toHaveBeenCalledOnce()

  await player.user.selectOptions(familyField(), '2')

  expect(commands.at(-1)).toEqual([98, 1, 9])
  expect(offer(/^Upgrade \+1/u)).toBeNull()
  expect(offer(/^Locked/u).disabled).toBe(true)

  const selectedState = {
    ...state,
    dialogPresentation: {
      ...state.dialogPresentation,
      choices: state.dialogPresentation.choices.map((entry, idx) => ({
        ...entry,
        selected: idx === 1,
      })),
    },
  }

  progression.update(selectedState)
  await player.press(/^Upgrade \+2/u)

  expect(commands.at(-1)).toEqual([98, 1, 9])

  progression.update(selectedState)
  await player.press('Confirmer l’achat')

  expect(commands.at(-1)).toEqual([99, 1, 9])

  await player.press('Repartir sans payer')

  expect(commands.at(-1)).toEqual([100, 0, 9])
})

it('removes the previous dialog and its handlers across independently keyed queries', async () => {
  const commands = []
  const { progression, player } = mountChoices((...args) => commands.push(args))

  progression.update(sampleProgressionState)
  setLanguage(localeSession.language)

  const panel = page()

  localeSession.language = 'en'
  progression.update({
    mode: 'dialog',
    windowToken: 6,
    dialogPresentation: {
      progression: 'plain',
      queryId: 10,
      title: 'Plain Choice',
      choices: [
        {
          label: 'Option & <1>',
          selectable: true,
          selected: false,
        },
        {
          label: 'Locked',
          selectable: false,
          selected: false,
        },
      ],
    },
  })
  await player.user.click(
    within(panel).getByRole('heading', { name: 'Plain Choice' }),
  )

  const lockedBtn = offer(/^Locked/u)

  expect(lockedBtn.disabled).toBe(true)

  lockedBtn.disabled = false
  await player.user.click(lockedBtn)

  expect(panel.textContent).toContain('Choose an improvement.')

  const confirmBtn = player.button('Confirm purchase')

  progression.update({ mode: 'map' })

  expect(panel.isConnected).toBe(false)
  expect(page()).toBeNull()

  confirmBtn.disabled = false
  confirmBtn.click()

  expect(commands).toEqual([])

  progression.update(sampleProgressionState)

  expect(page()).not.toBeNull()
  expect(page()).not.toBe(panel)
})

it('handles invalid family selection and focused select in progression choices', async () => {
  const commands = []
  const { progression, player } = mountChoices((...args) => commands.push(args))

  progression.update(sampleProgressionState)

  const famSel = familyField()

  famSel.focus()
  progression.update(sampleProgressionState)

  const withdrawn = new Option('Aucune', '')

  famSel.append(withdrawn)
  await player.user.selectOptions(famSel, withdrawn)

  expect(famSel.value).toBe('')

  await editUnrelatedField(player.user, page())

  const unrelated = document.createElement('button')

  page().append(unrelated)
  await player.user.click(unrelated)
  unrelated.remove()

  expect(commands).toEqual([])
})

it('allows a native selection callback to close the panel synchronously', async () => {
  const { progression, player } = mountChoices(() =>
    progression.update({ mode: 'map' }),
  )

  progression.update(sampleProgressionState)
  await player.pressKey(player.button(/^Upgrade \+1/u))

  expect(page()).toBeNull()
})

it('imports progression-choices safely when document is unavailable', async () => {
  installScreenComponents().dispose()
  await Promise.resolve()
  vi.resetModules()
  vi.doMock('../../web/ui/material-components.mjs', () => ({
    useScreenComponents: vi.fn(),
    screenHeaderMarkup: () => '',
    renderMarkup: vi.fn(),
  }))
  vi.doMock('../../web/ui/modal-boundary.mjs', () => ({
    useModalBoundary: vi.fn(),
  }))
  vi.stubGlobal('document', undefined)

  const noDocMod = await import('../../web/progression-choices.mjs')

  expect(typeof noDocMod.createProgressionChoices).toBe('function')

  vi.doUnmock('../../web/ui/material-components.mjs')
  vi.doUnmock('../../web/ui/modal-boundary.mjs')
})
