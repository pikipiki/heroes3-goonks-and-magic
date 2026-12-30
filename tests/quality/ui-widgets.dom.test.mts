import { userEvent, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { createAccordion } from '../../web/ui/accordion.mjs'
import { createActionTile } from '../../web/ui/action-tile.mjs'
import { createBattleLastSpell } from '../../web/ui/battle-last-spell.mjs'
import { useHeroSummary } from '../../web/ui/hero-summary.mjs'
import { useHeroNavigation } from '../../web/ui/hero-navigation.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { chooseOption, materialField } from './mobile-user-fixtures.mts'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
})

function paragraph(text: string | null): HTMLParagraphElement {
  const content = document.createElement('p')

  content.textContent = text

  return content
}

it('creates accordion and action tiles with and without cells or document', async () => {
  const parent = document.createElement('div')

  document.body.append(parent)

  const closed = createAccordion({
    parent,
    summaryText: 'Closed',
    content: [paragraph('One')],
  })

  expect(closed.textContent).toContain('Closed')
  expect(closed.textContent).toContain('One')

  const opened = createAccordion({
    parent,
    className: 'acc',
    summaryText: 'Open',
    content: [paragraph('Two')],
    open: true,
  })

  expect(opened.textContent).toContain('Open')
  expect(opened.textContent).toContain('Two')

  const { parentElement: existingHost } = opened
  const renewed = createAccordion({
    parent,
    existingHost,
    summaryText: 'New',
    content: [paragraph('Three')],
  })

  expect(renewed.textContent).toContain('New')
  expect(renewed.textContent).toContain('Three')

  if (existingHost === null) {
    throw new Error('Expected the existing accordion host')
  }

  expect(existingHost.parentElement).toBe(parent)

  const clicked = vi.fn()
  const simple = createActionTile()

  expect(simple.root).toBe(simple.button)

  const wrapped = createActionTile({
    className: 'tile',
    cellClassName: 'cell',
    captionClassName: 'cap',
    iconSrc: 'icon.svg',
    label: 'Build',
    disabled: true,
    withCell: true,
    onClick: clicked,
  })

  document.body.append(wrapped.root)
  await userEvent.click(wrapped.button)

  expect(clicked).not.toHaveBeenCalled()

  wrapped.button.disabled = false
  await userEvent.click(wrapped.button)

  expect(clicked).toHaveBeenCalledTimes(1)
  expect(wrapped.root.classList.contains('ui-action-tile-cell')).toBe(true)

  installScreenComponents().dispose()
  await Promise.resolve()
  vi.resetModules()
  vi.doMock('../../web/ui/mui-runtime.mjs', () => ({
    createMaterialElement: vi.fn(),
  }))
  vi.doMock('../../web/ui/render.mjs', () => ({ renderPreparedNodes: vi.fn() }))
  vi.stubGlobal('document', undefined)

  const noDocTile = await import('../../web/ui/action-tile.mjs')

  expect(typeof noDocTile.createActionTile).toBe('function')

  vi.doUnmock('../../web/ui/mui-runtime.mjs')
  vi.doUnmock('../../web/ui/render.mjs')
})

it('mounts the last acknowledged spell only on the battlefield', async () => {
  const root = document.createElement('div')
  const play = document.createElement('div')

  play.className = 'mobile-play'
  root.append(play)
  document.body.append(root)

  const banner = createBattleLastSpell(root)

  const status = () => within(play).queryByRole('status', { hidden: true })

  banner.update({ mode: 'map' })

  expect(status()).toBeNull()

  banner.update({
    mode: 'battle',
    battleCamera: { kind: 'spell', sequence: 1, label: '  ' },
  })
  banner.update({
    mode: 'battle',
    battleCamera: { kind: 'spell', sequence: 1 },
  })

  expect(status()).toBeNull()

  localeSession.language = 'en'
  banner.update({
    mode: 'battle',
    battleCamera: { kind: 'spell', sequence: 2, label: '{Magic Arrow}' },
  })

  const original = status()

  if (original === null) {
    throw new Error('Expected the last spell status')
  }

  expect(original.textContent).toContain('Last spell : Magic Arrow')

  banner.update({
    mode: 'battle',
    battleCamera: { kind: 'spell', sequence: 2, label: 'Ignored' },
  })

  expect(status()).toBe(original)

  localeSession.language = 'fr'
  banner.update({ mode: 'battle' }, { inBattle: true })

  const translatedStatus = status()

  if (translatedStatus === null) {
    throw new Error('Expected the translated last spell status')
  }

  expect(translatedStatus.textContent).toContain('Dernier sort : Magic Arrow')

  for (let cycle = 0; cycle < 3; cycle += 1) {
    const previous = status()

    banner.update({ mode: 'spellbook' }, { inBattle: true })

    expect(status()).toBeNull()

    if (previous === null) {
      throw new Error('Expected the previous last spell status')
    }

    expect(previous.isConnected).toBe(false)

    banner.update({ mode: 'battle' })

    expect(status()).not.toBe(previous)

    const restoredStatus = status()

    if (restoredStatus === null) {
      throw new Error('Expected the current last spell status')
    }

    expect(restoredStatus.textContent).toContain('Magic Arrow')
  }

  banner.update({ mode: 'map' })
  banner.update({ mode: 'battle' })

  expect(status()).toBeNull()

  installScreenComponents().dispose()
  await Promise.resolve()
  vi.resetModules()
  vi.doMock('../../web/ui/mui-runtime.mjs', () => ({
    disposeMaterialRoot: vi.fn(),
  }))
  vi.doMock('../../web/ui/render.mjs', () => ({ renderPreparedNodes: vi.fn() }))
  vi.stubGlobal('document', undefined)

  const noDocSpell = await import('../../web/ui/battle-last-spell.mjs')

  expect(typeof noDocSpell.createBattleLastSpell).toBe('function')

  vi.doUnmock('../../web/ui/mui-runtime.mjs')
  vi.doUnmock('../../web/ui/render.mjs')
})

it('positions hero summary by orientation and synchronizes hero navigation select', async () => {
  const viewport = document.createElement('div')

  viewport.id = 'mobile-viewport'

  const root = document.createElement('section')
  const header = document.createElement('header')
  const stats = document.createElement('div')

  stats.className = 'hero-primary'
  root.append(header, stats)
  viewport.append(root)
  document.body.append(viewport)

  useHeroSummary(root, null)
  Object.defineProperty(viewport, 'clientWidth', {
    configurable: true,
    value: 360,
  })
  Object.defineProperty(viewport, 'clientHeight', {
    configurable: true,
    value: 640,
  })
  useHeroSummary(root, header)
  useHeroSummary(root, header)

  expect(stats.parentElement).toBe(header)

  Object.defineProperty(viewport, 'clientWidth', {
    configurable: true,
    value: 844,
  })
  Object.defineProperty(viewport, 'clientHeight', {
    configurable: true,
    value: 390,
  })
  useHeroSummary(root, header)
  useHeroSummary(root, header)

  expect(stats.parentElement).toBe(root)

  const standaloneRoot = document.createElement('section')
  const standaloneHeader = document.createElement('header')
  const standaloneStats = document.createElement('div')

  standaloneStats.className = 'hero-primary'
  standaloneRoot.append(standaloneHeader, standaloneStats)
  useHeroSummary(standaloneRoot, standaloneHeader)

  expect(standaloneStats.parentElement).toBe(standaloneHeader)

  useHeroNavigation(null)

  const nav = document.createElement('nav')
  const clicks: Array<string> = []
  const tabBtn = document.createElement('button')

  tabBtn.dataset.heroTab = 'worn'
  tabBtn.textContent = 'Equipment'
  tabBtn.setAttribute('aria-pressed', 'true')
  tabBtn.addEventListener('click', () => clicks.push('worn'))

  const classicBtn = document.createElement('button')

  classicBtn.dataset.heroClassic = ''
  classicBtn.textContent = 'Classic'
  classicBtn.addEventListener('click', () => clicks.push('classic'))

  const rebalanceBtn = document.createElement('button')

  rebalanceBtn.dataset.heroSourceRebalance = ''
  rebalanceBtn.textContent = 'Rebalance'
  rebalanceBtn.disabled = true
  rebalanceBtn.addEventListener('click', () => clicks.push('rebalance'))
  nav.append(tabBtn, classicBtn, rebalanceBtn)
  document.body.append(nav)

  useHeroNavigation(nav)
  useHeroNavigation(nav)

  const section = () => materialField(/section|hero/iu)

  expect((await section()).textContent).toContain('Equipment')

  await chooseOption(await section(), 'Classic')
  rebalanceBtn.disabled = false
  useHeroNavigation(nav)
  await chooseOption(await section(), 'Rebalance')
  await chooseOption(await section(), 'Equipment')

  expect(clicks).toEqual(['classic', 'rebalance', 'worn'])

  tabBtn.setAttribute('aria-pressed', 'false')
  useHeroNavigation(nav)
})
