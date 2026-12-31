import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import {
  mapViewPreferences,
  saveMapView,
  USUAL_MAP_VIEW,
} from '../../../browser/map-view-preferences.mjs'
import { MapViewSettingsContainer } from './MapViewSettingsContainer'

beforeEach(() => {
  saveMapView(USUAL_MAP_VIEW)
})

it('saves the look of the unknown lands', async () => {
  const user = userEvent.setup()

  render(<MapViewSettingsContainer />)

  await user.click(screen.getByRole('combobox', { name: /Unknown lands/u }))
  await user.click(screen.getByRole('option', { name: 'Starry sky' }))

  expect(mapViewPreferences()).toEqual({
    ...USUAL_MAP_VIEW,
    mist: 'starfield',
  })
  expect(
    screen.getByRole('combobox', { name: /Unknown lands/u }),
  ).toHaveTextContent('Starry sky')
})

it('saves the height of the view', async () => {
  const user = userEvent.setup()

  render(<MapViewSettingsContainer />)

  await user.click(screen.getByRole('combobox', { name: /Height/u }))
  await user.click(screen.getByRole('option', { name: 'Medium' }))

  expect(mapViewPreferences()).toEqual({
    ...USUAL_MAP_VIEW,
    tilt: 'middle',
  })
})

it('saves the size of the sea waves', async () => {
  const user = userEvent.setup()

  render(<MapViewSettingsContainer />)

  await user.click(screen.getByRole('combobox', { name: /Sea waves/u }))
  await user.click(screen.getByRole('option', { name: 'Strong' }))

  expect(mapViewPreferences()).toEqual({ ...USUAL_MAP_VIEW, waves: 'strong' })
})

it('stops the weather', async () => {
  const user = userEvent.setup()

  render(<MapViewSettingsContainer />)

  await user.click(screen.getByRole('combobox', { name: /Weather/u }))
  await user.click(screen.getByRole('option', { name: 'None' }))

  expect(mapViewPreferences()).toEqual({ ...USUAL_MAP_VIEW, weather: 'off' })
})
