import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  defaultPool,
  flushAsync,
  installDomStubs,
  jsonResponse,
  matchId,
  mountHosted,
  secondMatchId,
  shortCode,
  storageKey,
} from './hosted-turn-notifications-fixtures.mjs'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  document.body.replaceChildren()
  localStorage.clear()
})

function dialogAllowsEscape(dialog) {
  return dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
}

function deletableMatchPreview(identifier) {
  return jsonResponse({
    matchId: identifier,
    players: 2,
    connectedPlayers: 0,
    computerPlayers: 0,
    canDelete: true,
    isHost: true,
  })
}

it('preserves both saved games while deletion is retried and removes only the acknowledged game', async () => {
  vi.useFakeTimers()
  installDomStubs()
  const requested = {
    endpoint: defaultPool,
    matchId,
    token: shortCode,
    name: 'Sunrise',
    players: 2,
  }
  const retained = {
    ...requested,
    matchId: secondMatchId,
    token: 'WXYZ1234ABCD',
    name: 'Moonrise',
  }
  localStorage.setItem(storageKey, JSON.stringify([requested, retained]))
  const acknowledgement = Promise.withResolvers()
  const deletion = vi
    .fn()
    .mockResolvedValueOnce(jsonResponse({}, 503))
    .mockReturnValueOnce(acknowledgement.promise)
  vi.stubGlobal(
    'fetch',
    vi.fn((url, options) => {
      if (options.method === 'DELETE')
        return deletion(String(url), options.headers)
      const identifier =
        options.headers.Authorization === `Bearer ${retained.token}`
          ? secondMatchId
          : matchId
      return Promise.resolve(
        String(url).includes('preview=1')
          ? deletableMatchPreview(identifier)
          : jsonResponse({ matchId: identifier, alertsEnabled: false }),
      )
    }),
  )

  const view = mountHosted({ language: 'en', requested: matchId })
  try {
    await flushAsync()
    const savedGames = () => JSON.parse(localStorage.getItem(storageKey))
    const remove = buttonByText(view.container, 'Delete game from server')
    const confirm = view.container.querySelector('[data-delete-confirm]')
    const dialog = view.container.querySelector('.hosted-delete-dialog')
    expect(remove.disabled).toBe(false)
    view.controller.activate(remove)
    expect(dialogAllowsEscape(dialog)).toBe(true)
    view.controller.activate(confirm)
    await flushAsync(749)
    expect(deletion).toHaveBeenCalledTimes(1)
    expect(dialog.getAttribute('aria-busy')).toBe('true')
    expect(confirm.disabled).toBe(true)
    const cancel = dialog.querySelector('[data-delete-cancel]')
    expect(cancel.disabled).toBe(true)
    view.controller.activate(remove)
    view.controller.activate(cancel)
    view.controller.activate(confirm)
    expect(deletion).toHaveBeenCalledTimes(1)
    expect(dialogAllowsEscape(dialog)).toBe(false)
    expect(dialog.open).toBe(true)
    expect(savedGames()).toEqual([requested, retained])
    const code = view.container.querySelector('[data-hosted-seat-code]')
    vi.mocked(fetch).mockClear()
    code.dispatchEvent(new Event('change', { bubbles: true }))
    expect(fetch).not.toHaveBeenCalled()

    await flushAsync(1)
    expect(deletion).toHaveBeenCalledTimes(2)
    expect(deletion.mock.calls[0]).toEqual(deletion.mock.calls[1])
    expect(savedGames()).toEqual([requested, retained])

    acknowledgement.resolve(jsonResponse({ error: 'match-not-found' }, 404))
    await flushAsync()
    expect(dialog.open).toBe(false)
    expect(savedGames()).toEqual([retained])
    expect(view.container.textContent).toContain('Moonrise')
    expect(view.container.textContent).toContain('Game deleted from server.')
  } finally {
    view.controller.dispose()
  }
})

it('removes the saved code after a late deletion receipt without updating the detached menu', async () => {
  vi.useFakeTimers()
  installDomStubs()
  const savedGame = {
    endpoint: defaultPool,
    matchId,
    token: shortCode,
    name: 'Sunrise',
    players: 2,
  }
  localStorage.setItem(storageKey, JSON.stringify([savedGame]))
  const acknowledgement = Promise.withResolvers()
  const requests = vi.fn((url, options) => {
    if (options.method === 'DELETE') return acknowledgement.promise
    return Promise.resolve(
      String(url).includes('preview=1')
        ? deletableMatchPreview(matchId)
        : jsonResponse({ matchId, alertsEnabled: false }),
    )
  })
  vi.stubGlobal('fetch', requests)

  const view = mountHosted({ language: 'en', requested: matchId })
  try {
    await flushAsync()
    const remove = buttonByText(view.container, 'Delete game from server')
    const confirm = view.container.querySelector('[data-delete-confirm]')
    expect(remove.disabled).toBe(false)
    view.controller.activate(remove)
    view.controller.activate(confirm)
    expect(confirm.disabled).toBe(true)
    expect(requests.mock.calls.at(-1)[1].method).toBe('DELETE')
    expect(JSON.parse(localStorage.getItem(storageKey))).toEqual([savedGame])

    view.controller.dispose()
    view.container.remove()
    requests.mockClear()
    Element.prototype.scrollIntoView.mockClear()
    acknowledgement.resolve(jsonResponse({}))
    await flushAsync()

    expect(JSON.parse(localStorage.getItem(storageKey))).toEqual([])
    expect(view.container.isConnected).toBe(false)
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
    expect(requests).not.toHaveBeenCalled()
  } finally {
    view.controller.dispose()
  }
})
