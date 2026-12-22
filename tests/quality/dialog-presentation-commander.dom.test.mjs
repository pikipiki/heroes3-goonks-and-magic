import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { screen } from 'storybook/test'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import {
  mountDialog,
  stubCanvasContext,
} from './dialog-presentation-fixtures.mjs'

const mocks = vi.hoisted(() => ({
  tree: vi.fn((tree, choices, options) => {
    const element = document.createElement('section')
    element.className = 'commander-tree'
    element.innerHTML =
      '<div class="tree-toolbar"></div><div data-tree-ability="3" data-expanded="true"></div><details class="tree-mastery"></details>'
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
const select = (view) => view.panel.querySelector('[data-commander-choice]')
const choose = (view, value) => {
  select(view).value = String(value)
  select(view).dispatchEvent(new Event('change', { bubbles: true }))
}

it('shows the commander summary, inspects skills and selects a skill by pointer', async () => {
  const view = mount()
  view.dialog.update(commander())
  expect(view.panel.querySelector('h2').textContent).toBe('Commander')
  expect(view.panel.dataset.commanderPicker).toBe('true')
  expect(view.panel.querySelector('.commander-summary h3').textContent).toMatch(
    /Paladin/,
  )
  expect(
    view.panel.querySelector('.commander-speed').getAttribute('aria-label'),
  ).toBe('Speed: 6')
  expect(
    view.panel.querySelector('.dialog-choice-description').textContent,
  ).toBe('More attack')
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '← Back',
  )
  expect(view.panel.querySelector('[data-dialog-cancel]')).toBeNull()
  choose(view, 2)
  choose(view, 0)
  await Promise.resolve()
  expect(
    view.panel.querySelector('.dialog-choice-description').textContent,
  ).toBe('More attack')
  choose(view, 1)
  expect(view.pointer).toHaveBeenCalledWith({ x: 26, y: 26 }, 1)
  choose(view, 9)
  view.panel
    .querySelector('h2')
    .dispatchEvent(new Event('change', { bubbles: true }))
  view.click('[data-dialog-confirm]')
  expect(view.command).toHaveBeenLastCalledWith(43)
  view.click('[data-dialog-classic]')
  expect(view.dialog.classic).toBe(true)
  expect(view.panel.isConnected).toBe(false)
  expect(view.refresh).toHaveBeenCalledOnce()
  view.dialog.update(commander({ windowToken: 5 }))
  expect(view.dialog.classic).toBe(true)
  view.dialog.update({ mode: 'map' })
  view.dialog.update(commander({ windowToken: 5 }))
  expect(view.dialog.classic).toBe(false)
  view.dialog.update(commander({ windowToken: 6 }, { choices: [choices[2]] }))
  expect(
    view.panel.querySelector('.dialog-choice-description').textContent,
  ).toBe('Choose a skill to read its effects.')
})

it('opens the specialization tree, keeps its state and selects abilities', () => {
  const view = mount()
  view.dialog.update(commander())
  expect(
    view.panel
      .querySelector('[data-commander-tree]')
      .classList.contains('primary'),
  ).toBe(true)
  view.click('[data-commander-tree]')
  expect(view.panel.dataset.tree).toBe('true')
  const tree = view.panel.querySelector('.commander-tree')
  expect(view.panel.querySelector('[data-commander-tree]').textContent).toBe(
    'Back',
  )
  expect(view.panel.querySelector('.tree-toolbar')).not.toBeNull()
  expect(view.panel.querySelector('[data-dialog-classic]')).toBeNull()
  tree.scrollTop = 40
  tree.querySelector('.tree-mastery').open = true
  tree.options.onFilter(2)
  const options = mocks.tree.mock.lastCall[2]
  expect(options).toMatchObject({ filter: 2, expanded: [3], masteryOpen: true })
  options.onSelect(9)
  expect(view.command).toHaveBeenLastCalledWith(96, 9)
  view.dialog.update(commander({}, { unit: undefined }))
  expect(screen.queryByLabelText(unit.name)).toBeNull()
  view.click('[data-commander-tree]')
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

it('labels the commander level up in French and confirms the pending skill from the tree', () => {
  localeSession.language = 'fr'
  const view = mount()
  const levelChoices = [choices[0], { ...choices[1], selected: true }]
  view.dialog.update(
    commander({ dialogKind: 'commander-level-up' }, { choices: levelChoices }),
  )
  expect(view.panel.querySelector('h2').textContent).toBe(
    'Progression du commandant',
  )
  expect(
    view.panel.querySelector('.dialog-copy p:not(.dialog-choice-description)')
      .textContent,
  ).toBe('Choisis une compétence à améliorer.')
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    'Valider la compétence',
  )
  expect(view.panel.querySelector('[data-commander-tree]').textContent).toBe(
    'Arbre de spécialisation',
  )
  view.click('[data-commander-tree]')
  expect(view.panel.querySelector('[data-commander-tree]').textContent).toBe(
    'Retour',
  )
  expect(view.panel.querySelector('[data-dialog-confirm]').textContent).toBe(
    '✓ Speed',
  )
  view.click('[data-dialog-confirm]')
  expect(view.command).toHaveBeenLastCalledWith(1)
  view.dialog.update(
    commander({ dialogKind: 'commander-level-up' }, { choices: [choices[0]] }),
  )
  view.dialog.update(commander({}, { choices: [] }))
  expect(view.panel.querySelector('h2').textContent).toBe('Commandant')
  localeSession.language = 'en'
  view.dialog.update(
    commander(
      { dialogKind: 'commander-level-up', windowToken: 9 },
      { choices: [choices[0]], commanderTree: undefined },
    ),
  )
  expect(view.panel.querySelector('h2').textContent).toBe('Commander level up')
  expect(view.panel.querySelector('.dialog-copy p').textContent).toBe(
    'Choose a skill to upgrade.',
  )
})

it('covers default refresh, stale choices, French fallback and a tree without choices', () => {
  localeSession.language = 'fr'
  const view = mountDialog(createDialogPresentation, { refresh: undefined })
  view.dialog.update(commander({}, { choices: [choices[2]] }))
  expect(
    view.panel.querySelector('.dialog-choice-description').textContent,
  ).toBe('Choisis une compétence pour lire ses effets.')
  const stale = document.createElement('input')
  stale.setAttribute('data-commander-choice', '')
  stale.value = '9'
  view.panel.append(stale)
  stale.dispatchEvent(new Event('change', { bubbles: true }))
  expect(view.pointer).not.toHaveBeenCalled()
  view.click('[data-dialog-classic]')
  expect(view.dialog.classic).toBe(true)
  view.dialog.show()
  mocks.tree.mockImplementationOnce(() => {
    const element = document.createElement('section')
    element.className = 'commander-tree'
    return element
  })
  view.dialog.update(commander({ windowToken: 8 }, { choices: undefined }))
  view.click('[data-commander-tree]')
  expect(mocks.tree.mock.lastCall[1]).toEqual([])
  expect(view.panel.querySelector('.tree-toolbar')).toBeNull()
})
