import { expect } from 'storybook/test'
import { getLanguage } from '../../../browser/locale-state.mjs'
import { saveMapView } from '../../../browser/map-view-preferences.mjs'
import { readMessage } from '../../../i18n/messages'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { MapViewPreferences } from '../../../browser/map-view-preferences.types.mjs'
import { MapViewSettingsContainer } from './MapViewSettingsContainer'

const USUAL: MapViewPreferences = { mist: 'clouds', tilt: 'low' }

function startWith(view: MapViewPreferences): () => () => void {
  return () => {
    saveMapView(view)

    return () => {
      saveMapView(USUAL)
    }
  }
}

const meta: Meta<typeof MapViewSettingsContainer> = {
  title: 'Menu/MapViewSettingsContainer',
  component: MapViewSettingsContainer,
}

export default meta

type Story = StoryObj<typeof MapViewSettingsContainer>
type ViewPlay = Pick<Parameters<NonNullable<Story['play']>>[0], 'canvas'>

async function playUsual({ canvas }: ViewPlay): Promise<void> {
  const text = readMessage('mapView.clouds', getLanguage())

  await expect(canvas.getByText(text)).toBeVisible()
}

async function playStarfield({ canvas }: ViewPlay): Promise<void> {
  const text = readMessage('mapView.starfield', getLanguage())

  await expect(canvas.getByText(text)).toBeVisible()
}

export const Usual: Story = { beforeEach: startWith(USUAL), play: playUsual }

export const Starfield: Story = {
  beforeEach: startWith({ mist: 'starfield', tilt: 'high' }),
  play: playStarfield,
}
