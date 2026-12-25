import { screen, userEvent, within } from 'storybook/test'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createBattleResult } from '../../web/battle-result.mjs'
import { paintCreaturePortraits } from '../../web/creature-portraits.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

vi.hoisted(() => {
  HTMLImageElement.prototype.decode = () => new Promise(() => {})
})

vi.mock('../../web/creature-portraits.mjs', async (importOriginal) => ({
  ...(await importOriginal()),
  paintCreaturePortraits: vi.fn(),
}))

const source = { width: 1600, height: 600 }

const resultState = (battleResult) => ({
  mode: 'dialog',
  dialogKind: 'battle-result',
  battleResult,
})

const victory = {
  won: true,
  description: 'Glorious {battle}',
  sides: [
    {
      name: 'Hero A',
      winner: true,
      portrait: [10, 20, 58, 64],
      losses: [{ id: 0, name: 'Pikeman', count: 3 }],
    },
    { name: 'Hero B', winner: false },
  ],
}

function openResult() {
  let now = 100

  vi.stubGlobal('performance', { now: () => now })

  const drawImage = vi.fn()
  const getContext = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue({ drawImage, clearRect: vi.fn() })
  const root = document.createElement('main')

  document.body.append(root)

  const command = vi.fn()
  const view = createBattleResult({ root, command })

  const elapse = (duration) => (now += duration)

  return { root, view, command, drawImage, getContext, elapse }
}

const text = (role, name) => screen.getByRole(role, { name }).textContent

const confirmation = () => screen.getByRole('button', { name: '✓ Confirm' })

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('createBattleResult', () => {
  it('renders victory/defeat casualties, paints side portraits after delay, and confirms once', async () => {
    const { root, view, command, drawImage, elapse } = openResult()

    expect(view.paint(source)).toBe(false)

    view.update({ mode: 'map' })

    expect(screen.queryByRole('heading')).toBeNull()

    view.update(resultState(victory))
    view.update(resultState(victory))

    expect(text('heading', 'Victory')).toBe('Victory')
    expect(screen.getByText('Glorious battle').tagName).toBe('P')
    expect(screen.getByText('Victorious').tagName).toBe('STRONG')
    expect(screen.getByText('Defeated').tagName).toBe('STRONG')
    expect(screen.getByText('−3').tagName).toBe('STRONG')
    expect(screen.getAllByText('No casualties')).toHaveLength(1)
    expect(root.hasAttribute('data-battle-result')).toBe(true)

    elapse(79)

    expect(view.paint(source)).toBe(true)
    expect(drawImage).not.toHaveBeenCalled()

    elapse(1)

    expect(view.paint(source)).toBe(true)
    expect(drawImage.mock.calls).toEqual([
      [source, 20, 20, 116, 64, 0, 0, 58, 64],
    ])

    expect(paintCreaturePortraits).toHaveBeenCalledTimes(2)

    const [[painted]] = paintCreaturePortraits.mock.calls

    expect(within(painted).getByText('Pikeman').tagName).toBe('SPAN')

    const user = userEvent.setup()

    await user.click(screen.getByRole('heading', { name: 'Hero A' }))

    expect(command).not.toHaveBeenCalled()

    await user.click(confirmation())
    await user.click(confirmation())

    expect(command.mock.calls).toEqual([[1]])
    expect(confirmation().disabled).toBe(true)
    expect(confirmation().getAttribute('aria-busy')).toBe('true')

    view.update(resultState({ won: false, description: 'Lost', sides: [] }))

    expect(await screen.findByRole('heading', { name: 'Defeat' })).toBeTruthy()
    expect(confirmation().disabled).toBe(true)

    view.update({ mode: 'map' })

    expect(within(root).queryByRole('heading')).toBeNull()
    expect(root.hasAttribute('data-battle-result')).toBe(false)
    expect(view.paint(source)).toBe(false)

    view.update(resultState(victory))

    expect(confirmation().disabled).toBe(false)
  })

  it('reports a side portrait that the browser refuses to draw', () => {
    const { view, getContext, elapse } = openResult()

    view.update(resultState(victory))
    elapse(80)
    getContext.mockReturnValue(null)

    expect(() => view.paint(source)).toThrow('Missing native picture')
  })

  it('waits for the new report to appear before it draws the portraits', async () => {
    const { view, drawImage, elapse } = openResult()

    view.update(resultState({ ...victory, sides: [] }))
    view.update(resultState(victory))
    elapse(80)
    view.paint(source)

    expect(drawImage).not.toHaveBeenCalled()

    await screen.findByText('Victorious')
    view.paint(source)

    expect(drawImage).toHaveBeenCalledOnce()
  })

  it('keeps the last report when the engine sends an incomplete one', () => {
    const report = vi.fn()
    const { view } = openResult()

    vi.stubGlobal('reportError', report)
    view.update(resultState(victory))
    view.update(resultState({ won: true }))

    expect(report).toHaveBeenCalled()
    expect(text('heading', 'Victory')).toBe('Victory')
    expect(screen.getByText('Glorious battle')).toBeTruthy()
  })
})
