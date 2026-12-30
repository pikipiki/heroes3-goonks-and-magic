import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  buttonByText,
  createMockRuntime,
  defaultPool,
  flushAsync,
  installDomStubs,
  jsonResponse,
  matchId,
  mountHosted,
  secondMatchId,
  shortCode,
  simulateClock,
  storageKey,
} from './hosted-turn-notifications-fixtures.mjs'
import {
  deletionDialog,
  enterCode,
  submitHostedCode,
} from './hosted-player-fixtures.mts'

interface AnswersFixture {
  preview?: () => unknown
  access?: unknown
}

interface MountedHost {
  container: HTMLDivElement
  controller: {
    activate(button: HTMLElement | undefined): void
    dispose(): void
  }
}

interface TestWindow {
  Module?: ReturnType<typeof createMockRuntime>['runtime']
}

declare const window: TestWindow

const preview = {
  matchId,
  players: 2,
  connectedPlayers: 0,
  canDelete: true,
}
let mounted: MountedHost

beforeEach(() => {
  simulateClock()
  installDomStubs()
  window.Module = createMockRuntime().runtime
})

afterEach(() => {
  mounted.controller.dispose()
  installScreenComponents().dispose()
  document.body.replaceChildren()
  localStorage.clear()
  delete window.Module
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function answerWith(answers: AnswersFixture): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url, { method } = {}) => {
      if (answers.preview === undefined) {
        throw new Error('Missing fixture entry')
      }

      const address = String(url)

      if (address.includes('preview=1')) return answers.preview()

      if (address.includes('/claim')) return jsonResponse(null)

      if (method === 'DELETE') return jsonResponse(null, 500)

      if (address.includes('alerts=1')) return jsonResponse({})

      return jsonResponse(answers.access)
    }),
  )
}

async function mountSaved(answers: AnswersFixture): Promise<MountedHost> {
  localStorage.setItem(
    storageKey,
    JSON.stringify({ endpoint: defaultPool, matchId, token: shortCode }),
  )
  answerWith({ preview: () => jsonResponse(preview), ...answers })
  mounted = mountHosted({ language: 'en', requested: matchId })
  await flushAsync()

  return mounted
}

it('forgets the presence of a game when the server sends an empty summary', async () => {
  const summaries = [preview, null, { ...preview, matchId: secondMatchId }]
  const { container } = await mountSaved({
    preview: () => jsonResponse(summaries.shift()),
  })

  expect(container.textContent).toContain('0/2 players connected')

  await flushAsync(15000)

  expect(container.textContent).toContain('Presence unverified')

  await flushAsync(15000)

  expect(summaries).toEqual([])
  expect(container.textContent).toContain('Presence unverified')
})

it('keeps the game when the deletion answer is empty', async () => {
  const { container, controller } = await mountSaved({})

  controller.activate(buttonByText(container, 'Delete game from server'))

  const { dialog, confirm } = deletionDialog(container)

  controller.activate(confirm)
  await flushAsync()

  if (dialog === null) {
    throw new Error('Missing fixture entry')
  }

  expect(dialog.open).toBe(false)
  expect(container.textContent).toContain('Could not confirm deletion.')
  expect(localStorage.getItem(storageKey)).toContain(matchId)
})

it.each([
  ['text', 'This access has expired.'],
  [null, 'Match unavailable.'],
])('explains an access answer without a match: %s', async (access, message) => {
  const { container, controller } = await mountSaved({ access })

  controller.activate(buttonByText(container, 'Resume match'))
  await flushAsync()

  expect(container.textContent).toContain(message)

  if (window.Module === undefined) {
    throw new Error('Missing fixture entry')
  }

  expect(window.Module._vcmiJoinHostedMatch).not.toHaveBeenCalled()
})

it('reports an empty invitation answer without saving a seat', async () => {
  answerWith({ preview: () => jsonResponse(preview) })
  mounted = mountHosted({ language: 'en' })

  const { container, controller } = mounted

  controller.activate(buttonByText(container, 'Join with a code'))
  await enterCode(container, 'ABCD')
  await submitHostedCode(container)
  await flushAsync()

  expect(container.textContent).toContain('Match unavailable.')
  expect(localStorage.getItem(storageKey)).toBeNull()
})
