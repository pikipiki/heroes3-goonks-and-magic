import React, { act, createElement } from 'react'
import { expect, it, vi } from 'vitest'
import {
  ConsequenceSummary,
  CopyCodeField,
  MediaViewer,
  NativeDialogForm,
} from '../../src/ui/game/services.jsx'
import {
  chooseMuiSelectOption,
  clickButtonMatching,
  iconURL,
  renderInGameTheme,
  setInputValue,
} from './src-ui-fixtures.mjs'

const formFields = [
  { id: 'agree', type: 'checkbox', label: 'Agree', required: true },
  {
    id: 'choice',
    type: 'radio',
    label: 'Choice',
    required: true,
    options: [
      { value: 1, label: 'One' },
      { value: 2, label: 'Two' },
    ],
  },
  {
    id: 'multi',
    type: 'multiple',
    label: 'Multi',
    required: true,
    options: [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
    ],
  },
  {
    id: 'pick',
    type: 'select',
    label: 'Pick',
    options: [
      { value: 'x', label: 'Option X' },
      { value: 'y', label: 'Option Y' },
    ],
  },
  { id: 'num', type: 'number', label: 'Num', min: 1, max: 5, required: true },
  { id: 'note', type: 'text', label: 'Note' },
  { id: 'skip', type: 'text', label: 'Skip', disabled: true },
]

it('handles CopyCodeField clipboard success/fallback and ConsequenceSummary', async () => {
  const onCopy = vi.fn().mockResolvedValue()
  const onAck = vi.fn()
  const onConfirm = vi.fn()
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(CopyCodeField, { key: 'cc1', code: 'ABC', onCopy }),
      createElement(CopyCodeField, { key: 'cc2', code: 'DEF' }),
      createElement(ConsequenceSummary, {
        key: 'cs',
        items: [{ id: 1, label: 'Loss', description: 'Gold lost' }],
        cost: { gold: 100 },
        recovered: { wood: 5 },
        iconURL,
        warning: 'Careful',
        acknowledged: true,
        onAcknowledge: onAck,
        onConfirm,
      }),
    ]),
  )
  const copyButtons = host.querySelectorAll(
    '[data-game-component="copy"] button',
  )
  await act(async () => {
    copyButtons[0].click()
    copyButtons[1].click()
  })
  vi.stubGlobal('navigator', {
    clipboard: { writeText: vi.fn().mockResolvedValue() },
  })
  await act(async () => {
    copyButtons[1].click()
    host
      .querySelector(
        '[data-game-component="consequences"] input[type="checkbox"]',
      )
      .click()
    host.querySelector('[data-game-component="consequences"] button').click()
  })
  expect(onCopy).toHaveBeenCalledWith('ABC')
  expect(onAck).toHaveBeenCalledWith(false)
  expect(onConfirm).toHaveBeenCalledTimes(1)
})

it('validates and updates NativeDialogForm across checkbox, radio, multiple, select, number and text fields', async () => {
  const onChange = vi.fn()
  const onSubmit = vi.fn()
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(NativeDialogForm, {
        key: 'nd1',
        fields: formFields,
        values: {
          agree: true,
          choice: 1,
          multi: ['a'],
          pick: 'x',
          num: 3,
          note: 'hi',
        },
        onChange,
        onSubmit,
        onCancel: vi.fn(),
      }),
      createElement(NativeDialogForm, {
        key: 'nd2',
        fields: formFields,
        values: { agree: true, choice: 1, multi: ['bad'], pick: 'x', num: 9 },
        onChange,
        onSubmit,
      }),
      createElement(NativeDialogForm, {
        key: 'nd3',
        fields: [
          {
            id: 'multi',
            type: 'multiple',
            label: 'Empty multi',
            options: [{ value: 'a', label: 'Alpha' }],
          },
        ],
        values: {},
        onChange,
        onSubmit,
      }),
    ]),
  )
  const forms = host.querySelectorAll('form[data-game-component="dynamic"]')
  const boxes = forms[0].querySelectorAll('input[type="checkbox"]')
  await act(async () => {
    boxes[0].click()
    forms[0].querySelectorAll('input[type="radio"]')[1].click()
    boxes[1].click()
    boxes[2].click()
    forms[2].querySelector('input[type="checkbox"]').click()
  })
  await chooseMuiSelectOption(
    forms[0].querySelector('[role="combobox"]'),
    'Option Y',
  )
  await setInputValue(forms[0].querySelector('input[type="number"]'), '4')
  await setInputValue(forms[0].querySelector('input[type="number"]'), '')
  await setInputValue(forms[0].querySelector('input[type="text"]'), 'updated')
  await act(async () => {
    forms[0].dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    )
    forms[1].dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    )
  })
  expect(onSubmit).toHaveBeenCalledTimes(1)
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ pick: 'y' }))
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ num: 4 }))
  expect(onChange).toHaveBeenCalledWith(
    expect.objectContaining({ note: 'updated' }),
  )
})

it('controls MediaViewer image and video playback, mute, seek and error handling', async () => {
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(MediaViewer, {
        key: 'img',
        src: '/pic.png',
        kind: 'image',
        title: 'Poster',
        caption: 'Art',
        onClose: vi.fn(),
      }),
      createElement(MediaViewer, {
        key: 'vid',
        src: '/clip.mp4',
        kind: 'video',
        title: 'Intro',
        caption: 'Movie',
      }),
    ]),
  )
  const video = host.querySelector('video')
  let paused = true
  let duration = Number.NaN
  Object.defineProperty(video, 'paused', {
    get: () => paused,
    configurable: true,
  })
  Object.defineProperty(video, 'duration', {
    get: () => duration,
    configurable: true,
  })
  video.play = vi.fn(async () => {
    paused = false
    video.dispatchEvent(new Event('play'))
  })
  video.pause = vi.fn(() => {
    paused = true
    video.dispatchEvent(new Event('pause'))
  })
  await act(async () => {
    video.dispatchEvent(new Event('loadedmetadata'))
    duration = 12
    video.dispatchEvent(new Event('loadedmetadata'))
    video.currentTime = 4
    video.dispatchEvent(new Event('timeupdate'))
  })
  const vidSection = host.querySelectorAll('[data-game-component="media"]')[1]
  await clickButtonMatching(vidSection, 'Play')
  await clickButtonMatching(vidSection, 'Pause')
  await clickButtonMatching(vidSection, 'Mute')
  await act(async () => {
    video.dispatchEvent(new Event('ended'))
  })
  await setInputValue(vidSection.querySelector('input[type="range"]'), '6')
  video.play = vi.fn(async () => {
    throw new Error('blocked')
  })
  await clickButtonMatching(vidSection, 'Play')
  expect(vidSection.textContent).toContain('Unable to play this media.')
  await act(async () => {
    host.querySelector('img').dispatchEvent(new Event('error'))
  })
  expect(
    host.querySelector('[data-game-component="media"]').textContent,
  ).toContain('Unable to play this media.')
})

it('refuses unknown choices and empty required fields', async () => {
  const onSubmit = vi.fn()
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(NativeDialogForm, {
        key: 'unknown',
        fields: formFields,
        values: { agree: true, choice: 3 },
        onChange: vi.fn(),
        onSubmit,
      }),
      createElement(NativeDialogForm, {
        key: 'empty',
        fields: formFields,
        values: {},
        onChange: vi.fn(),
        onSubmit,
      }),
    ]),
  )
  const forms = host.querySelectorAll('form[data-game-component="dynamic"]')
  await act(async () => {
    for (const form of forms)
      form.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      )
  })
  expect(onSubmit).not.toHaveBeenCalled()
  expect(forms[1].querySelector('input[type="radio"]:checked')).toBeNull()
})
