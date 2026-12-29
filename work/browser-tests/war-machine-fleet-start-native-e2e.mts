import assert from 'node:assert/strict'
import {
  beginAdventure,
  openLobby,
  openNativeJourney,
  selectScenario,
} from './native-journey.mjs'
import { enableOption } from './native-services-steps.mjs'

const browserName = process.env.TEST_BROWSER || 'chromium'
const mapsWithoutVendor = ['Goonks — Trésors de WoG', 'Dogs Of War']
const severalMachines = 'Multiple war machines'

async function startWithoutVendor(name: string): Promise<void> {
  const journey = await openNativeJourney({ browserName, language: 'en' })
  try {
    const { selectedMap } = await openLobby(journey)
    if (selectedMap !== name) await selectScenario(journey, name)
    await journey.page.getByRole('button', { name: 'Options WoG' }).tap()
    await enableOption(journey, severalMachines)
    await beginAdventure(journey)
    assert.deepEqual(journey.errors, [], `${name} starts without an error`)
    console.log('PASS', browserName, name)
  } finally {
    await journey.close()
  }
}

for (const name of mapsWithoutVendor) await startWithoutVendor(name)
