import { it, expect, vi, afterEach } from 'vitest'
import {
  createProgressionChoices,
  paintProgressionArtifacts,
} from '../../web/progression-choices.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { setLanguage } from '../../web/i18n.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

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

it('uses the commander career title and native dialog commands without purchase controls', () => {
  const root = document.createElement('div')
  document.body.append(root)
  localeSession.language = 'en'
  const command = vi.fn()
  const choices = createProgressionChoices({ root, command })
  expect(
    choices.update({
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
  expect(root.querySelector('h2').textContent).toBe('Commander career')
  expect(root.querySelector('details')).toBeNull()
  expect(root.querySelector('.career-effects').textContent).toContain(
    'Defense -30%',
  )
  expect(root.querySelector('.career-effects').textContent).toContain(
    'Improves with kills · Damage',
  )
  setLanguage('fr')
  expect(root.querySelector('h2').textContent).toBe('Carrière du commandant')
  expect(root.querySelector('[data-progression-choice]').textContent).toContain(
    'Combattant',
  )
  expect(root.querySelector('.career-effects').textContent).toContain(
    'Défense -30 %',
  )
  setLanguage('en')
  expect(root.querySelector('.progression-summary').textContent).toBe('Fighter')
  root.querySelector('[data-progression-confirm]').click()
  expect(command).toHaveBeenLastCalledWith(99, 0, 7)
  root.querySelector('header [data-progression-cancel]').click()
  expect(command).toHaveBeenLastCalledWith(100, 0, 7)
})

it('renders progression choices, handles families, selection, confirm, cancel and artifact icons', async () => {
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const progression = createProgressionChoices({
    root,
    command: (...args) => commands.push(args),
  })

  expect(progression.update({ mode: 'map' })).toBe(false)
  expect(root.querySelector('.progression-choices')).toBeNull()
  expect(progression.paint()).toBe(false)

  const state = sampleProgressionState
  localeSession.language = 'fr'
  expect(progression.update(state)).toBe(true)
  expect(progression.paint()).toBe(true)

  const panel = root.querySelector('.progression-choices')
  expect(panel.querySelector('[data-progression-choice="1"]')).toBeNull()
  const iconDraws = []
  for (const canvas of panel.querySelectorAll('[data-progression-icon]')) {
    canvas.getContext = () => ({ drawImage: (...args) => iconDraws.push(args) })
  }
  window.goonkArtifactAtlas = { width: 768, height: 768 }
  window.goonkArtifactIds = new Map([[4, 10]])
  paintProgressionArtifacts(panel)
  paintProgressionArtifacts(panel)
  expect(iconDraws).toHaveLength(1)

  const familySelect = panel.querySelector('[data-progression-family]')
  familySelect.value = '2'
  familySelect.dispatchEvent(new Event('change', { bubbles: true }))
  expect(commands.at(-1)).toEqual([98, 1, 9])
  expect(panel.querySelector('[data-progression-choice="0"]')).toBeNull()
  expect(panel.querySelector('[data-progression-choice="2"]').disabled).toBe(
    true,
  )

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
  panel.querySelector('[data-progression-choice="1"]').click()
  expect(commands.at(-1)).toEqual([98, 1, 9])

  progression.update(selectedState)
  panel.querySelector('[data-progression-confirm]').click()
  expect(commands.at(-1)).toEqual([99, 1, 9])
  panel.querySelector('[data-progression-cancel]').click()
  expect(commands.at(-1)).toEqual([100, 0, 9])
})

it('removes the previous dialog and its handlers across independently keyed queries', () => {
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const progression = createProgressionChoices({
    root,
    command: (...args) => commands.push(args),
  })
  progression.update(sampleProgressionState)
  window.dispatchEvent(new Event('goonk-language'))
  const panel = root.querySelector('.progression-choices')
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
  panel.querySelector('h2').click()
  const lockedBtn = panel.querySelector('[data-progression-choice="1"]')
  lockedBtn.disabled = false
  lockedBtn.click()
  expect(panel.textContent).toContain('Choose an improvement.')

  const confirmBtn = panel.querySelector('[data-progression-confirm]')
  progression.update({ mode: 'map' })
  expect(panel.isConnected).toBe(false)
  expect(root.querySelector('.progression-choices')).toBeNull()
  confirmBtn.disabled = false
  confirmBtn.click()
  expect(commands).toEqual([])
  progression.update(sampleProgressionState)
  expect(root.querySelector('.progression-choices')).not.toBe(panel)
})

it('handles invalid family selection and focused select in progression choices', () => {
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const progression = createProgressionChoices({
    root,
    command: (...args) => commands.push(args),
  })
  progression.update(sampleProgressionState)
  const panel = root.querySelector('.progression-choices')
  const famSel = panel.querySelector('[data-progression-family]')
  famSel.focus()
  progression.update(sampleProgressionState)
  famSel.value = ''
  famSel.dispatchEvent(new Event('change', { bubbles: true }))
  panel.dispatchEvent(new Event('change', { bubbles: true }))
  expect(commands).toEqual([])
})

it('allows a native selection callback to close the panel synchronously', () => {
  const root = document.createElement('div')
  document.body.append(root)
  const progression = createProgressionChoices({
    root,
    command: () => progression.update({ mode: 'map' }),
  })

  progression.update(sampleProgressionState)
  root.querySelector('[data-progression-choice="0"]').click()
  expect(root.querySelector('.progression-choices')).toBeNull()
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
