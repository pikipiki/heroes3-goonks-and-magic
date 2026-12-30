import { it, expect, afterEach } from 'vitest'
import {
  uiText,
  escapeUI,
  buttonContentMarkup,
  buttonMarkup,
  iconButtonMarkup,
  screenHeaderMarkup,
  actionDockMarkup,
  noticeMarkup,
  decorateButton,
  radioChoicesMarkup,
} from '../../web/ui/primitives.mjs'
import {
  screenContracts,
  screenSelector,
  screenContract,
} from '../../web/ui/contracts.mjs'
import {
  resourceCostMarkup,
  statGridMarkup,
  ratingMarkup,
  chipMarkup,
  creatureStatsMarkup,
  statComparisonMarkup,
} from '../../web/ui/data-display.mjs'
import {
  commanderSkillArt,
  createCommanderSkillIcon,
  createCommanderChoiceField,
  commanderChoiceMarkup,
} from '../../web/ui/commander-skill.mjs'
import { splitButtonNode } from '../../web/ui/split-button.mjs'
import { verticalTabsMarkup } from '../../web/ui/vertical-tabs.mjs'
import { localeSession } from '../../web/locale-state.mjs'

declare const window: { goonkAssetURLs?: { resources: { gold: string } } }

const defaultLanguage = localeSession.language

afterEach(() => {
  localeSession.language = defaultLanguage
  delete window.goonkAssetURLs
})

it('renders UI primitive markup helpers and decorates buttons across locales', () => {
  localeSession.language = 'fr'

  expect(uiText('Close', 'Fermer')).toBe('Fermer')

  localeSession.language = 'en'

  expect(uiText('Close', 'Fermer')).toBe('Close')
  expect(escapeUI(`a&<b>"'`)).toBe('a&amp;&lt;b&gt;&quot;&#39;')
  expect(escapeUI(undefined)).toBe('')

  expect(buttonContentMarkup({ label: 'Go', iconSrc: 'a.svg' })).toContain(
    '<img src="a.svg"',
  )
  expect(buttonContentMarkup({ label: 'Go', icon: '★' })).toContain('★')
  expect(buttonContentMarkup({ label: 'Go' })).not.toContain('ui-button-icon')

  expect(buttonMarkup({ label: 'Save', disabled: true })).toContain('disabled')
  expect(buttonMarkup({ label: 'Save' })).not.toContain('disabled')
  expect(iconButtonMarkup({ label: 'Close', disabled: true })).toContain(
    'disabled',
  )
  expect(iconButtonMarkup({ label: 'Close' })).toContain('✕')

  expect(
    screenHeaderMarkup({
      title: 'Title',
      titleId: 'hdr',
      subtitle: 'Sub',
      closeAttributes: 'data-close',
    }),
  ).toContain('id="hdr"')
  expect(screenHeaderMarkup({ title: 'Title' })).not.toContain('<p>')
  expect(actionDockMarkup('<button>OK</button>')).toContain('data-ui-actions')
  expect(noticeMarkup({ message: 'Bad', tone: 'error' })).toContain(
    'role="alert"',
  )
  expect(noticeMarkup({ message: 'Info' })).toContain('role="status"')

  const iconBtn = document.createElement('button')

  decorateButton(iconBtn, { icon: true })

  expect(iconBtn.classList.contains('ui-icon-button')).toBe(true)

  const backBtn = document.createElement('button')

  backBtn.textContent = '← Retour'
  decorateButton(backBtn)

  expect(backBtn.dataset.uiVariant).toBe('tonal')

  const primaryBtn = document.createElement('button')

  primaryBtn.className = 'primary'
  primaryBtn.textContent = 'Confirm'
  decorateButton(primaryBtn)

  expect(primaryBtn.dataset.uiVariant).toBe('filled')

  const plainBtn = document.createElement('button')

  plainBtn.textContent = 'Details'
  decorateButton(plainBtn)

  expect(plainBtn.dataset.uiVariant).toBe('tonal')

  decorateButton(plainBtn, { variant: 'outlined' })

  expect(plainBtn.dataset.uiVariant).toBe('outlined')

  expect(
    radioChoicesMarkup({
      name: 'diff',
      labelledBy: 'lbl',
      choices: [
        { value: '1', label: 'Easy', iconSrc: 'e.svg', checked: true },
        { value: '2', disabled: true },
      ],
    }),
  ).toContain('aria-labelledby="lbl"')
  expect(radioChoicesMarkup({ name: 'diff' })).toContain('aria-label="diff"')
})

it('matches screen contracts and renders data display, commander, split button and tabs markup', () => {
  expect(screenContracts.length).toBeGreaterThan(10)
  expect(screenSelector).toContain('#storage-manager')

  const storageEl = document.createElement('section')

  storageEl.id = 'storage-manager'

  expect(screenContract(storageEl)?.name).toBe('storage')

  window.goonkAssetURLs = {
    resources: { gold: 'gold.png' },
  }

  const costHtml = resourceCostMarkup({
    values: [5, 0, 0, 0, 0, 0, 1200, 3],
    resourceTypes: [
      { key: 'wood', name: 'Wood' },
      { key: 'mercury', name: 'Mercury' },
      { key: 'ore', name: 'Ore' },
      { key: 'sulfur', name: 'Sulfur' },
      { key: 'crystal', name: 'Crystal' },
      { key: 'gems', name: 'Gems' },
      { key: 'gold', name: 'Gold' },
      { key: 'customMod', name: 'Aether' },
    ],
  })

  expect(costHtml).toContain('1 200')
  expect(costHtml).toContain('Aether')

  delete window.goonkAssetURLs

  expect(resourceCostMarkup({ values: [0, 0, 0, 0, 0, 0, 50] })).toContain('50')

  expect(
    statGridMarkup([
      { name: 'ATK', value: 5, icon: '⚔' },
      { name: 'DEF', value: 3 },
    ]),
  ).toContain('ui-stat-grid')
  expect(ratingMarkup({ value: 3, label: '3 stars' })).toContain('3 stars')
  expect(ratingMarkup({ value: 2 })).toContain('2/5')
  expect(chipMarkup({ label: 'Active' })).toContain('data-ui-chip')

  const fullStats = creatureStatsMarkup(
    {
      attack: 9,
      defense: 8,
      damageMin: 4,
      damageMax: 7,
      health: 30,
      speed: 6,
      experienceRank: 4,
      inCombat: true,
      currentHealth: 20,
      shooter: true,
      remainingShots: 12,
      remainingRetaliations: 1,
    },
    { compact: true, className: 'extra' },
  )

  expect(fullStats).toContain('data-compact="true"')
  expect(fullStats).toContain('20/30')

  const minimalStats = creatureStatsMarkup(
    { inCombat: true, health: 10, shooter: true },
    {
      fields: [
        'attack',
        'currentHealth',
        'remainingShots',
        'remainingRetaliations',
      ],
    },
  )

  expect(minimalStats).toContain('10/10')
  expect(
    creatureStatsMarkup({ inCombat: true, health: 10, shooter: false }),
  ).toContain('10/10')
  expect(creatureStatsMarkup({})).toContain('0–0')
})

it('renders commander skill, split button and vertical tabs markup', () => {
  expect(commanderSkillArt(0)).toContain('attack.svg')
  expect(commanderSkillArt(99)).toBe('')
  expect(createCommanderSkillIcon(1).width).toBe(20)
  expect(createCommanderSkillIcon(1, { size: 32 }).height).toBe(32)
  expect(
    commanderChoiceMarkup(
      [
        { skillId: 0, label: 'Attack', selectable: true },
        { label: '', inspectable: false, selectable: false },
      ],
      -1,
    ),
  ).toContain('selected disabled')
  expect(
    commanderChoiceMarkup([{ label: 'Defense', inspectable: true }], 0),
  ).toContain('selected')

  expect(splitButtonNode().dataset.menuLabel).toBe('Choose option')
  expect(
    splitButtonNode({
      className: 'custom',
      disabled: true,
      options: [
        { value: '1', label: 'One', selected: true },
        { disabled: true },
      ],
    }).outerHTML,
  ).toContain('selected')

  expect(verticalTabsMarkup()).toContain('data-ui-tabs-vertical')
  expect(verticalTabsMarkup({ horizontal: true })).not.toContain(
    'data-ui-tabs-vertical',
  )
  expect(
    verticalTabsMarkup({
      className: 'tabs',
      landscapeOnly: true,
      items: [
        { label: 'One', selected: true, attributes: 'data-tab="1"' },
        { html: '<b>Two</b>' },
        {},
      ],
    }),
  ).toContain('data-ui-tabs-landscape')
})

it('keeps the commander prompt and unavailable choices in the native field', () => {
  localeSession.language = 'en'

  const choices = [{ skillId: 0, label: 'Attack', selectable: true }, {}]
  const field = createCommanderChoiceField(choices, -1, {
    label: 'Commander skill',
    prompt: 'Choose a skill',
  })
  const [select] = field.children

  if (!(select instanceof HTMLSelectElement)) {
    throw new Error('Missing commander skill select')
  }

  const [prompt, attack, unavailable] = select.options

  if (prompt === undefined || attack === undefined) {
    throw new Error('Missing skill prompt or attack')
  }

  if (unavailable === undefined) {
    throw new Error('Missing unavailable skill')
  }

  expect(select.getAttribute('aria-label')).toBe('Commander skill')
  expect(prompt.disabled).toBe(true)
  expect(prompt.selected).toBe(true)
  expect(attack.disabled).toBe(false)
  expect(attack.dataset.icon).toContain('attack.svg')
  expect(unavailable.disabled).toBe(true)
  expect(unavailable.textContent).toBe('Choose a skill')
})

it('retains the legacy comparison markup with optional gain and progress', () => {
  const markup = statComparisonMarkup({
    rows: [
      { name: 'Defense', short: 'DEF', value: '5' },
      {
        name: 'Attack',
        short: 'ATK',
        value: '7',
        gain: { label: '+1', tone: 'success' },
        progress: { label: 'Attack comparison', value: 30, buffer: 40 },
      },
    ],
  })

  expect(markup).toContain('<dd>5</dd>')
  expect(markup).toContain('data-ui-tone="success">+1')
  expect(markup).toContain('value="30" data-buffer="40"')
  expect(markup).toContain('aria-label="Attack comparison"')
})
