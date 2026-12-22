import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sampleMapState,
  sendState,
} from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('removes closed town selection content and restores focus on repeated opens', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  sendState(sampleMapState, environment)
  const openTowns = root.querySelector('[data-ui="towns"]')
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()

  for (const towns of [
    sampleMapState.towns,
    [...sampleMapState.towns].reverse(),
  ]) {
    sendState({ ...sampleMapState, towns }, environment)
    openTowns.focus()
    openTowns.click()
    expect(root.dataset.sheet).toBe('towns')
    const names = new RegExp(towns.map(({ name }) => name).join('|'), 'u')
    const rows = screen.getAllByRole('button', { name: names })
    expect(rows.map((row) => row.textContent)).toEqual(
      towns.map(({ name }) => name),
    )
    root.querySelector('[data-ui="close-sheet"]').click()
    expect(root.dataset.sheet).toBeUndefined()
    expect(rows.every((row) => !row.isConnected)).toBe(true)
    expect(screen.queryAllByRole('button', { name: names })).toEqual([])
    expect(document.activeElement).toBe(openTowns)
  }
  expect(command).not.toHaveBeenCalled()
})
