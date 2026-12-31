import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import {
  reliefPreferences,
  saveReliefPreferences,
} from '../../../browser/relief-preferences.mjs'
import { ReliefSettingsContainer } from './ReliefSettingsContainer'

beforeEach(() => {
  vi.unstubAllGlobals()
  saveReliefPreferences({ ...reliefPreferences(), choice: 'off' })
})

it('starts with the 3D display off', () => {
  render(<ReliefSettingsContainer isSupported />)

  expect(screen.getByRole('combobox', { name: /Display/u })).toHaveTextContent(
    'Off',
  )
})

it('saves the chosen display and asks the phone for its tilt', async () => {
  const user = userEvent.setup()
  const requestPermission = vi.fn(() => Promise.resolve('granted'))
  const tiltEvent = Object.assign(vi.fn(), { requestPermission })

  vi.stubGlobal('DeviceOrientationEvent', tiltEvent)
  render(<ReliefSettingsContainer isSupported />)

  await user.click(screen.getByRole('combobox', { name: /Display/u }))
  await user.click(screen.getByRole('option', { name: 'High 3D' }))

  expect(reliefPreferences().choice).toBe('high')
  expect(requestPermission).toHaveBeenCalledOnce()
  expect(screen.getByRole('combobox', { name: /Display/u })).toHaveTextContent(
    'High 3D',
  )
})

it('returns to the usual display without asking for the tilt', async () => {
  const user = userEvent.setup()
  const requestPermission = vi.fn()
  const tiltEvent = Object.assign(vi.fn(), { requestPermission })

  vi.stubGlobal('DeviceOrientationEvent', tiltEvent)
  saveReliefPreferences({ ...reliefPreferences(), choice: 'light' })
  render(<ReliefSettingsContainer isSupported />)

  await user.click(screen.getByRole('combobox', { name: /Display/u }))
  await user.click(screen.getByRole('option', { name: 'Off' }))

  expect(reliefPreferences().choice).toBe('off')
  expect(requestPermission).not.toHaveBeenCalled()
})

it('explains that this device cannot show the 3D display', () => {
  render(<ReliefSettingsContainer />)

  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  expect(screen.getByRole('heading')).toBeInTheDocument()
})
