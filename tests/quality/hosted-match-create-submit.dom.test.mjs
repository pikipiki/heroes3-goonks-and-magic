import { within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mountHostedMatchCreation } from '../../web/hosted-match-create.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { announceDialogClosed } from './browser-signal-fixtures.mjs'
import { controlNetworkLimits, reachLimit } from './network-limit-fixture.mjs'

class QuietImage {
  decode() {
    return Promise.reject(new Error('offline'))
  }
}

const castle = { id: 0, key: 'core:castle', name: 'Castle' }
const goonk = { id: 9, key: 'goonk:goonk', name: 'Goonk' }

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(payload),
  }
}

function mountCreation({
  french = false,
  onCreated = vi.fn(),
  onLaunch = vi.fn().mockResolvedValue(undefined),
} = {}) {
  const root = document.createElement('section')
  const open = document.createElement('button')

  document.body.append(root, open)

  const activate = mountHostedMatchCreation(
    root,
    open,
    'https://relay.example',
    french,
    onCreated,
    onLaunch,
  )

  return { root, open, activate, onCreated, onLaunch }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('Image', QuietImage)
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
    announceDialogClosed(this)
  }
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

async function flushAsync(milliseconds = 50) {
  await vi.advanceTimersByTimeAsync(milliseconds)
  await Promise.resolve()
  await Promise.resolve()
}

const controls = (view, name) =>
  within(view.root).getAllByRole('button', { name })

const submitButton = (view) =>
  controls(view, /^(?:Create match and get|Créer la partie et obtenir)/u)[0]

const copyInvitation = (view) =>
  controls(view, /^(?:Copy code|Copier le code)$/u)[0]

const invitation = (view) => within(view.root).getAllByRole('textbox')[0]

function expectSelected(field) {
  expect(document.activeElement).toBe(field)
  expect([field.selectionStart, field.selectionEnd]).toEqual([
    0,
    field.value.length,
  ])
}

const announcements = (view) =>
  within(view.root)
    .getAllByRole('status')
    .map((status) => status.textContent)

function duelFetchMock(bodies, postResponses) {
  let postIndex = 0

  return vi.fn((url, options = {}) => {
    if (options.method === 'POST') {
      bodies.push(JSON.parse(options.body))

      return Promise.resolve(postResponses[postIndex++])
    }

    return Promise.resolve(
      jsonResponse({
        scenarios: [
          {
            id: 'duel',
            name: 'Duel',
            width: 36,
            castles: [[castle, goonk], []],
            seats: [
              { color: 0, human: true, computer: true },
              { color: 1, human: true, computer: true },
            ],
          },
        ],
        turnMinutes: [0, 3],
      }),
    )
  })
}

it('handles create errors, retries with same requestId and succeeds with roomCode', async () => {
  const bodies = []
  const postResponses = [
    jsonResponse({ error: 'full' }, 409),
    jsonResponse({ error: 'rate-limit' }, 429),
    { ok: false, status: 400, json: () => Promise.reject(new Error('bad')) },
    jsonResponse(null),
    jsonResponse({ matchId: 'broken' }, 200),
    jsonResponse(
      { matchId: 'match-1', hostToken: 'HOST1', roomCode: 'ROOM9' },
      200,
    ),
  ]

  vi.stubGlobal('fetch', duelFetchMock(bodies, postResponses))
  vi.spyOn(Math, 'random').mockReturnValue(0.6)

  const writeText = vi
    .fn()
    .mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(new Error('denied'))

  vi.stubGlobal('navigator', { clipboard: { writeText } })

  const view = mountCreation()

  view.activate(view.open)

  const submit = submitButton(view)

  view.activate(submit)

  expect(bodies).toHaveLength(0)

  await flushAsync()
  view.activate(submit)
  view.activate(submit)
  await flushAsync()

  expect(announcements(view)).toContain('All dedicated slots are in use.')

  view.activate(submit)
  await flushAsync()

  expect(announcements(view)).toContain(
    'Too many matches were created recently. Try again later.',
  )
  expect(bodies[1].requestId).toBe(bodies[0].requestId)
  expect(bodies[0].factions).toEqual([9, null])

  view.activate(submit)
  await flushAsync()
  view.activate(submit)
  await flushAsync()
  view.activate(submit)
  await flushAsync()

  expect(announcements(view)).toContain(
    'Could not create the match. Try again.',
  )

  view.activate(submit)
  await flushAsync()

  expect(view.onCreated).toHaveBeenCalledWith('match-1', 'HOST1', 'Duel', 2)
  expect(announcements(view).join('\n')).toContain(
    'Share this code with your guests',
  )

  const copyButton = copyInvitation(view)

  view.activate(copyButton)
  await flushAsync()

  expect(copyButton.textContent).toBe('Copied')

  expect(writeText).toHaveBeenCalledWith('ROOM9')

  view.activate(copyButton)
  await flushAsync()
  expectSelected(invitation(view))

  const [launchButton] = controls(view, 'Launch game')

  view.activate(launchButton)

  expect(launchButton.disabled).toBe(true)

  await flushAsync()

  expect(launchButton.disabled).toBe(false)
  expect(view.onLaunch).toHaveBeenCalledOnce()
})

it('creates solo and per-seat matches in French and falls back without clipboard', async () => {
  const fetchMock = vi.fn((url, options = {}) => {
    if (options.method === 'POST') {
      const payload = JSON.parse(options.body)

      if (payload.humanSeats?.length === 1) {
        return Promise.resolve(
          jsonResponse({
            matchId: 'solo-1',
            hostToken: 'SOLO1',
            roomCode: 'SOLO1',
          }),
        )
      }

      return Promise.resolve(
        jsonResponse({
          matchId: 'seats-1',
          codes: [
            { seat: 0, code: 'RED0' },
            { seat: 1, code: 'BLUE1' },
          ],
        }),
      )
    }

    return Promise.resolve(
      jsonResponse({
        scenarios: [
          {
            id: 'duo',
            name: 'Duo',
            width: 36,
            castles: [[castle], [castle]],
            seats: [
              { color: 0, human: true, computer: true },
              { color: 1, human: true, computer: true },
            ],
          },
        ],
      }),
    )
  })

  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('navigator', {})

  const soloView = mountCreation({ french: true })

  soloView.activate(soloView.open)
  await flushAsync()

  const [computerButton] = controls(soloView, /Ordinateur$/u)

  soloView.activate(computerButton)
  soloView.activate(submitButton(soloView))
  await flushAsync()

  expect(announcements(soloView)).toContain(
    'Ta partie est prête à être lancée.',
  )
  expect(soloView.activate(soloView.open)).toBe(true)

  const seatView = mountCreation({ french: true })

  seatView.activate(seatView.open)
  await flushAsync()
  seatView.activate(submitButton(seatView))
  await flushAsync()

  expect(announcements(seatView)).toContain(
    'Partage son code avec chaque joueur, puis lance la partie.',
  )
  expect(within(seatView.root).getByText('Bleu')).toBeTruthy()

  const copyButton = copyInvitation(seatView)

  seatView.activate(copyButton)
  expectSelected(invitation(seatView))

  const [personalButton] = controls(seatView, /personnel/u)

  seatView.activate(personalButton)
})

it('creates match without seats array and handles personal code copy', async () => {
  const fetchMock = vi.fn((url, options = {}) => {
    if (options.method === 'POST') {
      return Promise.resolve(
        jsonResponse({
          matchId: 'classic-2',
          hostToken: 'H1',
          codes: [
            { seat: 0, code: 'H1' },
            { seat: 2, code: 'TAN2' },
          ],
        }),
      )
    }

    return Promise.resolve(
      jsonResponse({
        scenarios: [
          {
            id: 'classic',
            name: 'Classic',
            width: 36,
            castles: [[castle], [castle]],
          },
        ],
      }),
    )
  })

  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('navigator', {
    clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
  })

  const view = mountCreation()

  view.activate(view.open)
  await flushAsync()
  view.activate(submitButton(view))
  await flushAsync()

  expect(view.onCreated).toHaveBeenCalledWith('classic-2', 'H1', 'Classic', 2)
  expect(announcements(view)).toContain(
    'Share each invitation code with its player, then launch the game.',
  )
  expect(within(view.root).getByText('Tan')).toBeTruthy()
})

it('does not remount catalogue controls after the creation view is removed', async () => {
  const limits = controlNetworkLimits()
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(jsonResponse({}, 503))
    .mockResolvedValueOnce(jsonResponse({}, 500))

  vi.stubGlobal('fetch', fetchMock)

  const view = mountCreation()

  view.activate(view.open)
  view.root.remove()

  await reachLimit(limits, 750)
  await flushAsync()

  expect(fetchMock).toHaveBeenCalledTimes(2)

  const removed = within(view.root)

  expect(removed.queryByText(/^Loading/u)).toBeNull()
  expect(removed.queryByRole('button', { name: /^Retry/u })).toBeNull()
})
