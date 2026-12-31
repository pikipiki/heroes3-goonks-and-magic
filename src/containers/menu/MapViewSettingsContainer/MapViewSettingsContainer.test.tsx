import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import {
  mapViewPreferences,
  saveMapView,
} from '../../../browser/map-view-preferences.mjs'
import { MapViewSettingsContainer } from './MapViewSettingsContainer'

beforeEach(() => {
  saveMapView({ mist: 'clouds', tilt: 'low' })
})

it('saves the look of the unknown lands', async () => {
  const user = userEvent.setup()

  render(<MapViewSettingsContainer />)

  await user.click(screen.getByRole('combobox', { name: /Unknown lands/u }))
  await user.click(screen.getByRole('option', { name: 'Starry sky' }))

  expect(mapViewPreferences()).toEqual({ mist: 'starfield', tilt: 'low' })
  expect(
    screen.getByRole('combobox', { name: /Unknown lands/u }),
  ).toHaveTextContent('Starry sky')
})

it('saves the height of the view', async () => {
  const user = userEvent.setup()

  render(<MapViewSettingsContainer />)

  await user.click(screen.getByRole('combobox', { name: /Height/u }))
  await user.click(screen.getByRole('option', { name: 'Medium' }))

  expect(mapViewPreferences()).toEqual({ mist: 'clouds', tilt: 'middle' })
})
