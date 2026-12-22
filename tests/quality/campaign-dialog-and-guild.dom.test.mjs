import { it, expect, vi, afterEach } from 'vitest'
import { screen, userEvent } from 'storybook/test'

vi.hoisted(() => {
  if (
    typeof HTMLImageElement !== 'undefined' &&
    !HTMLImageElement.prototype.decode
  ) {
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  }
})

import {
  campaignDialogDraft,
  renderCampaignDialogForm,
  sendCampaignDialogReply,
  sendCampaignDialogDraft,
} from '../../web/campaign-dialog-form.mjs'
import { createThievesGuildView } from '../../web/thieves-guild-view.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
  delete window.Module
})

it('builds campaign dialog drafts from fallback fields', () => {
  expect(campaignDialogDraft({ queryId: 1 })).toEqual({
    queryId: 1,
    selection: 0,
    text: '',
  })
  expect(
    campaignDialogDraft({
      queryId: 2,
      choices: [{ value: 4 }],
      draft: { text: 'Hero' },
    }),
  ).toEqual({ queryId: 2, selection: 4, text: 'Hero' })
  expect(campaignDialogDraft({ queryId: 3, initial: 2, selection: 7 })).toEqual(
    { queryId: 3, selection: 7, text: '' },
  )
  expect(campaignDialogDraft({ queryId: 4, initial: 9 })).toEqual({
    queryId: 4,
    selection: 9,
    text: '',
  })
})

it('renders campaign dialog inputs, pictures, radio and checklist forms', () => {
  localeSession.language = 'fr'
  const icons = []
  const confirmed = vi.fn()
  const drafts = []
  const model = {
    queryId: 5,
    kind: 'checklist',
    multiple: true,
    inputLabel: 'Name',
    pictures: [
      { mediaKey: 'cmp.res/11_out.avi', rect: { x: 0, y: 0, w: 10, h: 10 } },
      { rect: { x: 1, y: 2, w: 10, h: 10 }, hint: 'Hint' },
      { rect: { x: 2, y: 3, w: 10, h: 10 }, label: 'Label' },
      { rect: { x: 3, y: 4, w: 10, h: 10 } },
    ],
    choices: [
      { value: 1, label: 'First', hint: 'Extra' },
      { value: 2, label: 'Second' },
    ],
  }
  const draft = { queryId: 5, selection: 1, text: 'Init' }
  const form = renderCampaignDialogForm(model, draft, {
    confirm: confirmed,
    icons,
    onDraft: (next) => drafts.push(next),
  })
  document.body.append(form)
  expect(icons).toHaveLength(3)

  const textInput = form.querySelector('[data-campaign-input]')
  textInput.value = 'Updated'
  textInput.dispatchEvent(new Event('input', { bubbles: true }))
  expect(draft.text).toBe('Updated')

  const checks = form.querySelectorAll('[data-campaign-choice]')
  checks[1].checked = true
  checks[1].dispatchEvent(new Event('change', { bubbles: true }))
  expect(draft.selection).toBe(3)
  checks[0].checked = false
  checks[0].dispatchEvent(new Event('change', { bubbles: true }))
  expect(draft.selection).toBe(2)

  form.dispatchEvent(new Event('submit', { cancelable: true }))
  expect(confirmed).toHaveBeenCalledTimes(1)

  localeSession.language = 'en'
  const picIcons = []
  const picDraft = { queryId: 6, selection: 1, text: '' }
  const picForm = renderCampaignDialogForm(
    {
      queryId: 6,
      kind: 'pictures',
      pictures: [
        { rect: { x: 0, y: 0, w: 10, h: 10 } },
        { rect: { x: 5, y: 5, w: 10, h: 10 } },
      ],
      choices: [{ value: 1, label: 'Pic 1' }],
    },
    picDraft,
    { confirm: vi.fn(), icons: picIcons },
  )
  expect(picIcons).toHaveLength(2)
  picForm
    .querySelector('[data-campaign-choice="1"]')
    .dispatchEvent(new Event('change', { bubbles: true }))
  expect(picDraft.selection).toBe(1)

  const emptyForm = renderCampaignDialogForm(
    { queryId: 7, kind: 'text' },
    { queryId: 7, selection: 0, text: '' },
    { confirm: vi.fn(), icons: [] },
  )
  expect(emptyForm.querySelectorAll('fieldset')).toHaveLength(0)
})

it('validates and marshals campaign dialog replies and drafts to WASM memory', () => {
  expect(
    sendCampaignDialogReply({ queryId: 1, selection: 0, text: '' }, null),
  ).toBe(false)
  const heap = new Uint8Array(4096)
  const replies = []
  const drafts = []
  const freed = []
  const wasmModule = {
    HEAPU8: heap,
    _malloc: vi.fn(() => 64),
    _free: (ptr) => freed.push(ptr),
    _vcmiMobileCampaignReply: (...args) => replies.push(args),
    _vcmiMobileCampaignDraft: (...args) => drafts.push(args),
  }
  window.Module = wasmModule

  expect(sendCampaignDialogReply({ queryId: -1, selection: 0, text: '' })).toBe(
    false,
  )
  expect(
    sendCampaignDialogReply({ queryId: 1, selection: 0, text: 'bad\0text' }),
  ).toBe(false)
  expect(
    sendCampaignDialogReply({
      queryId: 1,
      selection: 0,
      text: 'x'.repeat(2050),
    }),
  ).toBe(false)

  wasmModule._malloc.mockReturnValueOnce(0)
  expect(
    sendCampaignDialogReply({ queryId: 1, selection: 0, text: 'ok' }),
  ).toBe(false)

  expect(
    sendCampaignDialogReply({ queryId: 7, selection: 3, text: 'Hi' }),
  ).toBe(true)
  expect(replies).toEqual([[7, 3, 64]])
  expect(heap[64]).toBe(72)
  expect(heap[65]).toBe(105)
  expect(heap[66]).toBe(0)

  expect(sendCampaignDialogDraft({ queryId: 8, selection: 4, text: '' })).toBe(
    true,
  )
  expect(drafts).toEqual([[8, 4, 64]])
  expect(freed).toEqual([64, 64])
})

const guildPlayers = [
  {
    color: 0,
    hero: 'Orrin',
    heroPortrait: 4,
    creatureId: 2,
    creature: 'Angel',
    personality: 'Warrior',
    primarySkills: [8, 6, 4, 3],
  },
  {
    color: 1,
    hero: '',
    creature: '',
    personality: 'CustomAI',
    primarySkills: [2],
  },
  {
    color: 99,
    personality: '',
  },
]

const guildRows = [
  { label: 'Towns', ranks: { 0: 1, 1: 2 } },
  { label: 'Heroes', ranks: { 0: 2, 1: 1 } },
  { label: 'Gold', ranks: { 0: 1, 1: 3 } },
  { label: 'Custom Metric', ranks: { 0: 1 } },
]

it('renders thieves guild rankings, profiles, tabs, radar and kingdom comparisons', async () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  const panel = document.createElement('section')
  panel.dataset.kind = 'thieves-guild'
  document.body.append(panel)
  const guild = createThievesGuildView(panel)

  localeSession.language = 'en'
  guild.update(null)
  await userEvent.click(screen.getByText('Details'))
  expect(panel.querySelector('.guild-profile').textContent).toContain(
    'No intelligence available.',
  )
  guild.update({ players: guildPlayers, rows: guildRows })
  expect(screen.getByText(/Warrior/)).toBeTruthy()
  panel.querySelector('[data-guild-view="radar"]').click()

  localeSession.language = 'fr'
  guild.update({
    players: guildPlayers,
    rows: guildRows,
    primaryIcons: [1, 2, 3, 4],
  })
  panel.querySelector('[data-guild-view="intelligence"]').click()
  expect(panel.querySelector('[data-guild-radar]')).toBeNull()
  const playerSelect = panel.querySelector('[data-guild-player]')
  playerSelect.value = '99'
  playerSelect.dispatchEvent(new Event('change', { bubbles: true }))
  playerSelect.value = '1'
  playerSelect.dispatchEvent(new Event('change', { bubbles: true }))
  expect(panel.querySelector('.guild-profile').textContent).toContain(
    'CustomAI',
  )

  panel.querySelector('[data-guild-view="radar"]').click()
  const compareSelect = panel.querySelector('[data-guild-compare]')
  compareSelect.value = '0'
  compareSelect.dispatchEvent(new Event('change', { bubbles: true }))
  expect(panel.querySelector('.guild-radar-status').textContent).toContain(
    '3 classements connus',
  )
  guild.update({ players: guildPlayers, rows: guildRows })
  guild.update({ players: [guildPlayers[0], guildPlayers[2]], rows: guildRows })
  const nextCompare = panel.querySelector('[data-guild-compare]')
  nextCompare.value = '99'
  nextCompare.dispatchEvent(new Event('change', { bubbles: true }))
  const nextPlayer = panel.querySelector('[data-guild-player]')
  nextPlayer.value = '99'
  nextPlayer.dispatchEvent(new Event('change', { bubbles: true }))
  nextCompare.value = '0'
  nextCompare.dispatchEvent(new Event('change', { bubbles: true }))
  nextCompare.remove()
  nextPlayer.value = '0'
  nextPlayer.dispatchEvent(new Event('change', { bubbles: true }))
  panel.dispatchEvent(new Event('change', { bubbles: true }))

  panel.dataset.kind = 'other'
  panel.querySelector('[data-guild-view="rankings"]').click()
  panel.dataset.kind = 'thieves-guild'
  localeSession.language = 'en'
  guild.update({
    players: guildPlayers,
    rows: [{ label: undefined, ranks: {} }],
  })
  expect(panel.querySelector('.guild-radar-status').textContent).toContain(
    'at least 3 known rankings',
  )
  panel.querySelector('[data-guild-compare]').value = ''
  panel
    .querySelector('[data-guild-compare]')
    .dispatchEvent(new Event('change', { bubbles: true }))
  expect(panel.querySelector('[data-guild-radar]')).toBeNull()
})

it('formats radar chart values in English and French for thieves guild', async () => {
  const capturedModels = []
  vi.resetModules()
  vi.doMock('../../web/ui/material-components.mjs', async () => {
    const actual = await vi.importActual('../../web/ui/material-components.mjs')
    return {
      ...actual,
      useRadarChart: (host, model) => {
        capturedModels.push(model)
        return vi.fn()
      },
    }
  })
  const { createThievesGuildView: createMockedGuild } =
    await import('../../web/thieves-guild-view.mjs')
  const panel = document.createElement('section')
  panel.dataset.kind = 'thieves-guild'
  document.body.append(panel)
  const guild = createMockedGuild(panel)
  localeSession.language = 'en'
  guild.update({ players: guildPlayers, rows: guildRows })
  panel.querySelector('[data-guild-view="radar"]').click()
  expect(capturedModels[0].series[0].valueFormatter(2)).toBe('Rank 2')

  localeSession.language = 'fr'
  guild.update({ players: guildPlayers, rows: guildRows })
  expect(capturedModels.at(-1).series[0].valueFormatter(2)).toBe('Rang 2')
  vi.doUnmock('../../web/ui/material-components.mjs')
})
