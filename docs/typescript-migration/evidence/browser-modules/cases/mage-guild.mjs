import { describe, releaseScreen, send, series, speak } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { playScreen, pressSomething, takeSteps } from '../screen-play.mjs'

const spells = Array.from({ length: 12 }, (_spell, index) => ({
  id: 10 + index,
  name: index % 3 ? `Spell <${index}>` : undefined,
  level: 1 + (index % 4),
  description: ['', '{Deals} damage', undefined][index % 3],
  x: index,
  y: 2 * index,
}))
const guildFields = {
  town: [4, 5],
  faction: ['goonk:goonk', 'core:castle', 'castle', 'unknown', ''],
  levels: [0, 1, 3, 4, 5, '2'],
  built: [0, 1, 2, 3, 5],
  spells: [spells, spells, spells.slice(0, 5), [], undefined],
  allSpells: [{ x: 5, y: 6 }, null],
  canResearch: [true, false],
}

function play(module, seed, address) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  speak(random)
  return playScreen(
    '<div class="mobile-play"></div><div><canvas id="mobile-scene"></canvas></div>',
    async ({ stage, journal }) => {
      const note =
        (name) =>
        (...request) =>
          journal.push([name, ...request])
      const guild = module.createMageGuild({
        root: stage,
        command: note('command'),
        pointer: note('pointer'),
        resetView: note('reset'),
        asset: (path) =>
          pick([path, path, undefined, '']) && `./assets/${path}`,
      })
      let state
      const update = (following) => {
        state = following
        guild.update(state)
        journal.push(guild.active, { ...stage.dataset }, describe(stage))
      }
      const open = () =>
        update({ mode: 'mage-guild', mageGuild: sample(guildFields, random) })
      const press = () => {
        pressSomething(stage, random)
        journal.push(guild.active, describe(stage))
      }
      open()
      await takeSteps(12, random, [
        open,
        () => update(structuredClone(state)),
        () => {
          speak(random)
          window.dispatchEvent(new Event('goonk-language'))
          journal.push(describe(stage))
        },
        press,
        press,
        press,
        press,
        () => {
          const image = stage.querySelector('img')
          if (image) send(image, 'error')
          journal.push(describe(stage))
        },
        () => next(3) || update({ mode: pick(['town', 'map', undefined]) }),
      ])
      guild.update({ mode: 'town' })
      await releaseScreen(address)
    },
  )
}

export default function* mageGuildCases() {
  yield* series(200, play)
}
