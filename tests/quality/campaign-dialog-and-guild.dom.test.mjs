import { it, expect, vi, afterEach } from 'vitest'
import { screen, userEvent, within } from 'storybook/test'

import {
  campaignDialogDraft,
  renderCampaignDialogForm,
  sendCampaignDialogReply,
  sendCampaignDialogDraft,
} from '../../web/campaign-dialog-form.mjs'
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

it('renders campaign dialog inputs, pictures, radio and checklist forms', async () => {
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

  const textInput = screen.getByRole('textbox', { name: 'Name' })

  await userEvent.clear(textInput)
  await userEvent.type(textInput, 'Updated')

  expect(draft.text).toBe('Updated')

  await userEvent.click(screen.getByRole('checkbox', { name: /^Second/u }))

  expect(draft.selection).toBe(3)

  await userEvent.click(screen.getByRole('checkbox', { name: /^First/u }))

  expect(draft.selection).toBe(2)
  expect(drafts.at(-1)).toEqual({ queryId: 5, selection: 2, text: 'Updated' })

  form.requestSubmit()

  expect(confirmed).toHaveBeenCalledTimes(1)

  localeSession.language = 'en'

  const picIcons = []
  const picDraft = { queryId: 6, selection: 0, text: '' }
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

  document.body.append(picForm)
  await userEvent.click(screen.getByRole('radio', { name: 'Pic 1' }))

  expect(picDraft.selection).toBe(1)

  const emptyForm = renderCampaignDialogForm(
    { queryId: 7, kind: 'text' },
    { queryId: 7, selection: 0, text: '' },
    { confirm: vi.fn(), icons: [] },
  )

  expect(within(emptyForm).queryByRole('group')).toBeNull()
})

it('refuses numbered pictures that come without their choices', () => {
  const model = { queryId: 8, kind: 'pictures', pictures: [{ rect: {} }] }
  const draft = { queryId: 8, selection: 0, text: '' }
  const options = { confirm: vi.fn(), icons: [] }

  expect(() => renderCampaignDialogForm(model, draft, options)).toThrow(
    TypeError,
  )
})

it('validates and marshals campaign dialog replies and drafts to WASM memory', () => {
  expect(
    sendCampaignDialogReply({ queryId: 1, selection: 0, text: '' }, null),
  ).toBe(false)
  expect(
    sendCampaignDialogDraft({ queryId: 1, selection: 0, text: '' }, {}),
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
