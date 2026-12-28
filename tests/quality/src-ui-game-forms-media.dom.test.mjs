import React, { createElement, useState } from 'react'
import { screen, waitFor, within } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import {
  ConsequenceSummary,
  CopyCodeField,
  MediaViewer,
  NativeDialogForm,
} from '../../src/components/game/services.mts'
import { failImage, reportPlayback } from './browser-signal-fixtures.mjs'
import { reactPlayer, inReact } from './react-player-fixtures.mjs'
import { iconURL, renderInGameTheme } from './src-ui-fixtures.mjs'

const user = reactPlayer()

const area = (name) => screen.getByRole('region', { name })

const region = (name, element) =>
  createElement('section', { key: name, 'aria-label': name }, element)

const completeValues = {
  agree: true,
  choice: 2,
  multi: ['b'],
  pick: 'y',
  num: 4,
  note: 'updated',
}

const submitWithEnter = async (name, field) => {
  within(area(name)).getByRole('textbox', { name: field }).focus()
  await user.keyboard('{Enter}')
}

function LiveForm({ initial, onChange, ...props }) {
  const [values, setValues] = useState(initial)

  const update = (next) => {
    onChange(next)
    setValues(next)
  }

  const live = { ...props, values, onChange: update }

  return createElement(NativeDialogForm, live)
}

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

  await renderInGameTheme(
    createElement(React.Fragment, null, [
      region('Hosted', createElement(CopyCodeField, { code: 'ABC', onCopy })),
      region('Shared', createElement(CopyCodeField, { code: 'DEF' })),
      region(
        'Summary',
        createElement(ConsequenceSummary, {
          items: [{ id: 1, label: 'Loss', description: 'Gold lost' }],
          cost: { gold: 100 },
          recovered: { wood: 5 },
          iconURL,
          warning: 'Careful',
          acknowledged: true,
          onAcknowledge: onAck,
          onConfirm,
        }),
      ),
    ]),
  )

  const summary = area('Summary')

  const copy = (name) =>
    user.click(within(area(name)).getByRole('button', { name: 'Copy code' }))

  vi.stubGlobal('navigator', {})
  await copy('Hosted')
  await copy('Shared')

  expect(await within(area('Hosted')).findByText('Code copied.')).toBeTruthy()
  expect((await within(area('Shared')).findByRole('status')).textContent).toBe(
    'Automatic copy unavailable. Select and copy the code.',
  )

  const code = within(area('Shared')).getByRole('textbox')

  expect(document.activeElement).toBe(code)
  expect([code.selectionStart, code.selectionEnd]).toEqual([0, 3])

  const writeText = vi.fn().mockResolvedValue()

  vi.stubGlobal('navigator', { clipboard: { writeText } })
  await copy('Shared')

  expect(await within(area('Shared')).findByText('Code copied.')).toBeTruthy()
  expect(writeText).toHaveBeenCalledExactlyOnceWith('DEF')

  await user.click(within(summary).getByRole('checkbox'))
  await user.click(within(summary).getByRole('button', { name: 'Confirm' }))

  expect(onCopy).toHaveBeenCalledWith('ABC')
  expect(onAck).toHaveBeenCalledWith(false)
  expect(onConfirm).toHaveBeenCalledTimes(1)
})

const emptyMulti = {
  id: 'multi',
  type: 'multiple',
  label: 'Empty multi',
  options: [{ value: 'a', label: 'Alpha' }],
}

it('validates and updates NativeDialogForm across checkbox, radio, multiple, select, number and text fields', async () => {
  const onChange = vi.fn()
  const onSubmit = vi.fn()
  const complete = {
    agree: true,
    choice: 1,
    multi: ['a'],
    pick: 'x',
    num: 3,
    note: 'hi',
  }
  const invalid = { ...complete, multi: ['bad'], num: 9 }
  const handlers = { onChange, onSubmit }

  await renderInGameTheme(
    createElement(React.Fragment, null, [
      region(
        'Complete',
        createElement(LiveForm, {
          fields: formFields,
          initial: complete,
          onCancel: vi.fn(),
          ...handlers,
        }),
      ),
      region(
        'Invalid',
        createElement(LiveForm, {
          fields: formFields,
          initial: invalid,
          ...handlers,
        }),
      ),
      region(
        'Empty',
        createElement(LiveForm, {
          fields: [emptyMulti],
          initial: {},
          ...handlers,
        }),
      ),
    ]),
  )

  const form = within(area('Complete'))
  const emptyArea = area('Empty')
  const agree = form.getByRole('checkbox', { name: 'Agree' })
  const confirm = form.getByRole('button', { name: 'Confirm' })

  await user.click(agree)

  expect(confirm.disabled).toBe(true)

  await user.click(agree)
  await user.click(form.getByRole('radio', { name: 'Two' }))
  await user.click(form.getByRole('checkbox', { name: 'Alpha' }))

  expect(confirm.disabled).toBe(true)

  await user.click(form.getByRole('checkbox', { name: 'Beta' }))
  await user.click(within(emptyArea).getByRole('checkbox', { name: 'Alpha' }))

  expect(onChange).toHaveBeenLastCalledWith({ multi: ['a'] })

  await user.click(form.getByRole('combobox'))
  await user.click(await screen.findByRole('option', { name: 'Option Y' }))
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())

  const amount = form.getByRole('spinbutton', { name: 'Num' })

  await user.clear(amount)

  expect(confirm.disabled).toBe(true)

  await user.type(amount, '4')

  const note = form.getByRole('textbox', { name: 'Note' })

  await user.clear(note)
  await user.type(note, 'updated')
  await submitWithEnter('Complete', 'Note')
  await submitWithEnter('Invalid', 'Note')

  expect(onSubmit).toHaveBeenCalledExactlyOnceWith(completeValues)
})

function controlPlayback(video) {
  const state = { paused: true, duration: Number.NaN }

  for (const key of ['paused', 'duration'])
    Object.defineProperty(video, key, {
      get: () => state[key],
      configurable: true,
    })

  video.play = vi.fn(async () => {
    state.paused = false
    inReact(reportPlayback, video, 'play')
  })
  video.pause = vi.fn(() => {
    state.paused = true
    inReact(reportPlayback, video, 'pause')
  })

  return state
}

it('controls MediaViewer image and video playback, mute, seek and error handling', async () => {
  await renderInGameTheme(
    createElement(React.Fragment, null, [
      region(
        'Picture',
        createElement(MediaViewer, {
          src: '/pic.png',
          kind: 'image',
          title: 'Poster',
          caption: 'Art',
          onClose: vi.fn(),
        }),
      ),
      region(
        'Film',
        createElement(MediaViewer, {
          src: '/clip.mp4',
          kind: 'video',
          title: 'Intro',
          caption: 'Movie',
        }),
      ),
    ]),
  )

  const film = within(area('Film'))

  const press = (name) => user.click(film.getByRole('button', { name }))

  const video = film.getByLabelText('Intro')
  const position = film.getByRole('slider', { name: 'Video position' })
  const playback = controlPlayback(video)

  inReact(reportPlayback, video, 'loadedmetadata')

  expect(position.disabled).toBe(true)

  playback.duration = 12
  inReact(reportPlayback, video, 'loadedmetadata')

  expect(position.disabled).toBe(false)

  video.currentTime = 4
  inReact(reportPlayback, video, 'timeupdate')

  expect(position.value).toBe('4')

  await press('Play')

  expect(video.play).toHaveBeenCalledOnce()

  await press('Pause')

  expect(video.pause).toHaveBeenCalledOnce()

  await press('Mute')

  expect(video.muted).toBe(true)

  inReact(reportPlayback, video, 'ended')
  position.focus()
  await user.keyboard('{ArrowRight}{ArrowRight}')

  expect(video.currentTime).toBe(6)

  video.play = vi.fn(async () => {
    throw new Error('blocked')
  })
  await press('Play')

  expect((await film.findByRole('alert')).textContent).toBe(
    'Unable to play this media.',
  )

  const picture = within(area('Picture'))

  inReact(failImage, picture.getByRole('img', { name: 'Poster' }))

  expect(picture.getByRole('alert').textContent).toBe(
    'Unable to play this media.',
  )
})

it('refuses unknown choices and empty required fields', async () => {
  const onSubmit = vi.fn()

  const form = (values, busy = false) =>
    createElement(NativeDialogForm, {
      fields: formFields,
      values,
      busy,
      onChange: vi.fn(),
      onSubmit,
    })

  await renderInGameTheme(
    createElement(React.Fragment, null, [
      region('Unknown', form({ agree: true, choice: 3 })),
      region('Empty', form({})),
      region('Busy', form(completeValues, true)),
    ]),
  )

  for (const name of ['Unknown', 'Empty', 'Busy']) {
    const confirm = within(area(name)).getByRole('button', { name: 'Confirm' })

    await submitWithEnter(name, 'Note')
    confirm.form.requestSubmit()

    expect(confirm.disabled).toBe(true)
  }

  expect(onSubmit).not.toHaveBeenCalled()
  expect(
    within(area('Empty')).queryByRole('radio', { checked: true }),
  ).toBeNull()
})
