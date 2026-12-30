import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { screen, userEvent, waitFor, within } from 'storybook/test'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  mountDialog,
  stubCanvasContext,
} from './dialog-presentation-fixtures.mts'
import { editUnrelatedField } from './mobile-user-fixtures.mts'

const mocks = vi.hoisted(() => ({
  tree: vi.fn((tree, choices, options) => {
    const element = document.createElement('section')

    element.className = 'commander-tree'
    element.setAttribute('aria-label', 'Tree')
    element.innerHTML =
      '<div data-tree-ability="3" data-expanded="true"></div><div class="tree-mastery" role="group"><button type="button">Master skills</button></div>'

    const mastery = within(element).getByRole('group')

    mastery.addEventListener('click', () => {
      mastery.dataset.expanded = 'true'
    })
    options.toolbarHost.setAttribute('role', 'toolbar')
    options.toolbarHost.textContent = 'Filter abilities'
    element.options = options

    return element
  }),
}))

vi.mock('../../web/progression-choices.mjs', () => ({
  createProgressionChoices: () => ({ update: () => false, paint: () => false }),
}))
vi.mock('../../web/campaign-media.mjs', () => ({
  closeCampaignMediaViewer: vi.fn(),
}))
vi.mock('../../web/commander-tree.mjs', () => ({
  renderCommanderTree: mocks.tree,
}))

const { createDialogPresentation } =
  await import('../../web/dialog-presentation.mjs')

const mount = () => mountDialog(createDialogPresentation)

const button = (view, name) =>
  within(view.panel).queryByRole('button', { name })

const press = (view, name) =>
  userEvent.click(within(view.panel).getByRole('button', { name }))

const title = (view) =>
  within(view.panel).getByRole('heading', { level: 2 }).textContent

beforeEach(() => stubCanvasContext())
afterEach(() => {
  vi.restoreAllMocks()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const choices = [
  {
    label: 'Attack',
    description: 'More attack',
    inspectable: true,
    skillId: 0,
  },
  {
    label: 'Speed',
    description: 'Faster',
    selectable: true,
    rect: { x: 10, y: 20, w: 31, h: 11 },
    skillId: 1,
  },
  { label: 'Locked', skillId: 2 },
]
const unit = {
  name: 'Paladin',
  speed: 6,
  attack: 5,
  defense: 4,
  damageMin: 1,
  damageMax: 3,
  health: 30,
}

const commander = (extra = {}, presentation = {}) => ({
  mode: 'dialog',
  dialogKind: 'commander',
  windowToken: 4,
  dialogPresentation: {
    title: 'Commander',
    queryId: 1,
    choices,
    unit,
    commanderTree: { abilities: [] },
    ...presentation,
  },
  ...extra,
})

const specializationTree = (view) =>
  within(view.panel).getByRole('region', { name: 'Tree' })

const toolbar = (view) => within(view.panel).queryByRole('toolbar')

const description = (view) => {
  const area = within(view.panel)

  return area.getByText(
    (_text, element) => element.id === 'dialog-choice-description',
  ).textContent
}

const select = (view) =>
  within(view.panel).getByLabelText(
    /^(?:Commander skill|Compétence du commandant)/u,
    { selector: 'select' },
  )

const choose = (view, value) =>
  userEvent.selectOptions(select(view), String(value))

it('shows the commander summary, inspects skills and selects a skill by pointer', async () => {
  const view = mount()

  view.dialog.update(commander())

  expect(title(view)).toBe('Commander')
  expect(view.panel.dataset.commanderPicker).toBe('true')

  const area = within(view.panel)

  expect(area.getByRole('heading', { level: 3, name: /Paladin/u })).toBeTruthy()
  expect(area.getByLabelText('Speed: 6')).toBeTruthy()
  expect(description(view)).toBe('More attack')
  expect(button(view, '← Back')).toBeTruthy()
  expect(button(view, /^(?:Close|← No|Cancel)/u)).toBeNull()

  const locked = select(view).options[2]

  expect(locked.disabled).toBe(true)

  locked.disabled = false
  await choose(view, 2)

  expect(select(view).value).toBe('2')
  expect(view.pointer).not.toHaveBeenCalled()

  await choose(view, 0)
  await Promise.resolve()

  expect(description(view)).toBe('More attack')

  await choose(view, 1)

  expect(view.pointer).toHaveBeenCalledWith({ x: 26, y: 26 }, 1)

  select(view).append(new Option('Withdrawn skill', '9'))
  await choose(view, 9)
  await editUnrelatedField(userEvent, view.panel)
  await Promise.resolve()
  await press(view, 'Close')

  expect(view.command).toHaveBeenLastCalledWith(43)

  await press(view, 'Classic view')

  expect(view.dialog.classic).toBe(true)
  expect(view.panel.isConnected).toBe(false)
  expect(view.refresh).toHaveBeenCalledOnce()

  view.dialog.update(commander({ windowToken: 5 }))

  expect(view.dialog.classic).toBe(true)

  view.dialog.update({ mode: 'map' })
  view.dialog.update(commander({ windowToken: 5 }))

  expect(view.dialog.classic).toBe(false)

  view.dialog.update(commander({ windowToken: 6 }, { choices: [choices[2]] }))

  expect(description(view)).toBe('Choose a skill to read its effects.')
})

it('opens the specialization tree, keeps its state and selects abilities', async () => {
  const view = mount()

  view.dialog.update(commander())

  const openTree = button(view, 'Specialization tree')

  expect(openTree.classList.contains('primary')).toBe(true)

  await userEvent.click(openTree)

  expect(view.panel.dataset.tree).toBe('true')

  const tree = specializationTree(view)

  expect(button(view, 'Back')).toBeTruthy()
  expect(toolbar(view)).toBeTruthy()
  expect(button(view, 'Classic view')).toBeNull()

  tree.scrollTop = 40
  await userEvent.click(
    within(tree).getByRole('button', { name: 'Master skills' }),
  )
  tree.options.onFilter(2)

  await waitFor(() =>
    expect(mocks.tree.mock.lastCall[2]).toMatchObject({
      filter: 2,
      expanded: [3],
      masteryOpen: true,
    }),
  )

  const options = mocks.tree.mock.lastCall[2]

  options.onSelect(9)

  expect(view.command).toHaveBeenLastCalledWith(96, 9)

  view.dialog.update(commander({}, { unit: undefined }))

  expect(screen.queryByLabelText(unit.name)).toBeNull()

  await press(view, 'Back')

  expect(view.panel.dataset.tree).toBe('false')

  view.dialog.update(
    commander(
      { dialogKind: 'message' },
      { commanderTree: undefined, choices: [] },
    ),
  )
  view.dialog.update(commander())

  expect(view.panel.dataset.tree).toBe('false')
})

it('labels the commander level up in French and confirms the pending skill from the tree', async () => {
  localeSession.language = 'fr'

  const view = mount()
  const levelChoices = [choices[0], { ...choices[1], selected: true }]

  view.dialog.update(
    commander({ dialogKind: 'commander-level-up' }, { choices: levelChoices }),
  )

  expect(title(view)).toBe('Progression du commandant')
  expect(
    within(view.panel).getByText('Choisis une compétence à améliorer.'),
  ).toBeTruthy()
  expect(button(view, 'Valider la compétence')).toBeTruthy()
  expect(button(view, 'Arbre de spécialisation')).toBeTruthy()

  button(view, 'Arbre de spécialisation').click()

  expect(button(view, 'Retour')).toBeTruthy()
  expect(button(view, '✓ Speed')).toBeTruthy()

  await press(view, '✓ Speed')

  expect(view.command).toHaveBeenLastCalledWith(1)

  view.dialog.update(
    commander({ dialogKind: 'commander-level-up' }, { choices: [choices[0]] }),
  )
  view.dialog.update(commander({}, { choices: [] }))

  expect(title(view)).toBe('Commandant')

  localeSession.language = 'en'
  view.dialog.update(
    commander(
      { dialogKind: 'commander-level-up', windowToken: 9 },
      { choices: [choices[0]], commanderTree: undefined },
    ),
  )

  expect(title(view)).toBe('Commander level up')
  expect(
    within(view.panel).getByText('Choose a skill to upgrade.'),
  ).toBeTruthy()
})

it('covers default refresh, stale choices, French fallback and a tree without choices', async () => {
  localeSession.language = 'fr'

  const view = mountDialog(createDialogPresentation, { refresh: undefined })

  view.dialog.update(commander({}, { choices: [choices[2]] }))

  expect(description(view)).toBe('Choisis une compétence pour lire ses effets.')

  const stale = document.createElement('input')

  stale.setAttribute('data-commander-choice', '')
  view.panel.append(stale)
  await userEvent.type(stale, '9')
  await userEvent.tab()

  expect(view.pointer).not.toHaveBeenCalled()

  await press(view, 'Classic view')

  expect(view.dialog.classic).toBe(true)

  view.dialog.show()
  mocks.tree.mockImplementationOnce(() => {
    const element = document.createElement('section')

    element.className = 'commander-tree'

    return element
  })
  view.dialog.update(commander({ windowToken: 8 }, { choices: undefined }))
  await press(view, 'Arbre de spécialisation')

  expect(mocks.tree.mock.lastCall[1]).toEqual([])
  expect(toolbar(view)).toBeNull()
})

it('ignores a queued tree filter once the commander has closed', async () => {
  const view = mount()

  view.dialog.update(commander())
  await press(view, 'Specialization tree')

  const options = mocks.tree.mock.lastCall[2]
  const before = mocks.tree.mock.calls.length

  options.onFilter(2)
  view.dialog.update({ mode: 'map' })
  await Promise.resolve()

  expect(screen.queryByRole('toolbar')).toBeNull()
  expect(mocks.tree.mock.calls).toHaveLength(before)
  expect(view.command).not.toHaveBeenCalled()
})
