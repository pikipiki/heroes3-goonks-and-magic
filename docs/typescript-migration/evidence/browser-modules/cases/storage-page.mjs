import { describe, releaseScreen, series, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import {
  createDisk,
  createLocks,
  gameFiles,
  savedGames,
} from '../opfs-inputs.mjs'
import { freshCopy } from '../page-fixture.mjs'
import { playScreen, pressSomething, takeSteps } from '../screen-play.mjs'
import { settle } from '../virtual-clock.mjs'

const page = '<main id="storage-manager"></main>'

export function prepare() {
  globalThis.opfsDouble = { list: () => ({}) }
  document.body.innerHTML = page
}

const keepFailure = (random) =>
  random.next(4) || localStorage.setItem('heroes-goonk.storage-failed', 'true')

function play(_module, seed, address) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  speak(random)
  localStorage.clear()
  sessionStorage.clear()
  localStorage.setItem('heroes-goonk.asset-index.v1', '{}')
  localStorage.setItem('player-setting', 'kept')
  keepFailure(random)
  document.title = pick(['HEROES GOONK', 'Stockage'])
  const journalOf = []
  return playScreen(
    page,
    async ({ stage, journal }) => {
      journal.push(journalOf)
      const files = { ...savedGames, ...(next(4) ? gameFiles : {}) }
      const disk = createDisk(files, journal, random, 12)
      globalThis.opfsDouble = disk
      const note = () =>
        journal.push(
          document.title,
          describe(stage),
          Object.keys(disk.stored),
          { ...localStorage },
        )
      await freshCopy(address)
      note()
      for (let turn = 0; turn < 4; turn++) await settle()
      note()
      const press = () => {
        pressSomething(stage, random)
        note()
      }
      const click = (selector) => () => {
        stage.querySelector(selector)?.click()
        note()
      }
      const clearEverything = async () => {
        click('#clear-game')()
        const confirm = stage.querySelector('#confirm-clear')
        confirm?.click()
        if (confirm) confirm.disabled = false
        confirm?.click()
        for (let turn = 0; turn < 12; turn++) {
          await settle()
          note()
        }
      }
      await takeSteps(14, random, [
        press,
        press,
        press,
        click('#clear-game'),
        click('#clear-game'),
        click('#confirm-clear'),
        click('#confirm-clear'),
        clearEverything,
        clearEverything,
        click('#cancel-clear'),
        note,
        note,
      ])
      for (let turn = 0; turn < 20; turn++) await settle()
      note()
      for (const path of Object.keys(savedGames))
        if (!(path in disk.stored)) throw new Error(`${path} was lost`)
      await releaseScreen(address)
    },
    {
      navigator: { locks: createLocks([], random), language: 'fr' },
      caches: pick([
        undefined,
        {
          keys: async () => [
            'heroes-goonk-shell:/x',
            `heroes-goonk-shell:${new URL('../', address).pathname}:1`,
          ],
          delete: async (name) =>
            journalOf.push(['forget', name.endsWith(':1')]),
        },
      ]),
    },
  )
}

export default function* storagePageCases() {
  yield* series(300, play)
}
