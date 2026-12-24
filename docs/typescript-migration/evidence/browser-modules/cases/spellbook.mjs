import { describe, releaseScreen, send, series, speak } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { playScreen, pressSomething, takeSteps } from '../screen-play.mjs'
import { settle } from '../virtual-clock.mjs'

const spells = Array.from({ length: 9 }, (_spell, index) => ({
  id: [0, 15, 16, 30, 41, 46, 53, 60, 62][index],
  name: index % 4 ? `Spell <${index}>` : undefined,
  cost: [5, 12, 4, 30, 0, 8, 25, 1, 10][index],
  level: 1 + (index % 4),
  target: ['enemy', 'ally', 'none', 'location', 'creature', undefined][
    index % 6
  ],
  description: ['Deals {damage}.', '', undefined][index % 3],
  enabled: index % 3 !== 2,
  ...(index % 2 ? { x: 10 * index, y: 20 } : { x: index }),
}))
const bookFields = {
  mana: [0, 4, 10, 20, 40, 40, 40],
  manaLimit: [40, undefined, NaN],
  school: [-1, 0, 1, 2, 3, 9],
  page: [0, 0, 1, 2],
  pages: [1, 2, 3],
  combatSpells: [true, false],
  scrollable: [true, false],
  readOnly: [false, false, false, true],
  heroSpellPower: [
    { original: 3, effective: 5 },
    { original: 3, effective: 3 },
    { original: 3 },
  ],
}

const drawBook = (random) => ({
  inCombat: random.pick([true, true, false, undefined]),
  spells: random.pick([
    undefined,
    [],
    ...Array(8).fill(spells.slice(random.next(4), 4 + random.next(6))),
  ]),
  ...sample(bookFields, random),
})

const scripts = {
  pictures: ['full', 'broken', 'broken', 'broken', 'leave'],
  sort: ['full', 'cast', 'sort', 'page', 'found', 'page', 'found'],
  schools: ['full', 'cast', 'school', 'found', 'found', 'page', 'found'],
  contexts: ['full', 'cast', 'context', 'found', 'swap', 'found', 'browse'],
  menus: ['full', 'cast', 'school', 'reuse', 'menu', 'scroll', 'menu'],
  refused: [
    'full',
    'cast',
    'turnedOff',
    'found',
    'poor',
    'found',
    'full',
    'found',
  ],
  cancelled: ['full', 'begin', 'leave', 'back', 'begin', 'fight', 'back'],
}

function play(module, seed, address, script) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  speak(random)
  localStorage.setItem(
    'heroes-goonk.spell-one-click',
    pick(['true', 'false', 'false']),
  )
  return playScreen(
    '<div class="mobile-play"></div>',
    async ({ stage, journal }) => {
      if (next(4)) {
        const game = document.createElement('canvas')
        game.id = 'canvas'
        stage.append(game)
      }
      const orders = []
      const spellbook = module.createMobileSpellbook({
        root: stage,
        command: (...request) => {
          orders.push(request)
          journal.push(request)
        },
      })
      let state = {}
      const list = () => stage.querySelector('.spell-list')
      const note = () =>
        journal.push(spellbook.active, list()?.scrollTop, describe(stage))
      const update = (following) => {
        state = following
        spellbook.update(state)
        note()
      }
      const open = () =>
        update({
          mode: 'spellbook',
          heroId: pick([7, 7, 7, 8, undefined]),
          heroName: pick(['Adela', undefined]),
          spellbook: pick([null, ...Array(9).fill(drawBook(random))]),
        })
      const change = (book) =>
        update({ ...state, spellbook: { ...state.spellbook, ...book } })
      const press = () => {
        pressSomething(stage, random)
        note()
      }
      const click = (selector) => () => {
        stage.querySelector(selector)?.click()
        note()
      }
      const answer = () => {
        const [action, value] = orders.pop() ?? []
        const page = Number(state.spellbook?.page) + value
        const changes = {
          50: { page, spells },
          51: { school: value - 1, spells: spells.slice(value) },
          70: { combatSpells: value === 1, spells: spells.slice(3) },
        }
        if (changes[action]) change(changes[action])
      }
      const reuse = async () => {
        change({ ...drawBook(random), inCombat: pick([true, false]), pages: 3 })
        for (let turn = 0; turn < 4; turn++) {
          click('[data-reuse]')()
          await settle()
          answer()
          await settle()
        }
      }
      const findPage = async () => {
        const { spellbook: book } = state
        const missing = [...(book?.spells ?? [])].slice(pick([0, 5, 9]))
        change({ page: pick([0, 1, 2]), pages: 3, spells: missing, mana: 40 })
        click('[data-reuse]')()
        await settle()
        answer()
        await settle()
      }
      const cast = () => {
        click('[data-cast-spell]')()
        const mana = state.spellbook?.mana
        const spent = pick([mana - 1, mana, undefined])
        update({ ...state, mode: pick(['battle', 'spellbook', 'map']) })
        update({ ...state, mode: 'battle', heroMana: spent })
        update({
          ...state,
          mode: 'spellbook',
          spellbook: { ...state.spellbook, mana: spent },
        })
      }
      const inMode = (mode) => () => update({ ...state, mode })
      const only = (from) => () =>
        change({ spells: spells.slice(from, from + 1 + next(3)) })
      const scenes = {
        full: () => {
          open()
          update({
            mode: 'spellbook',
            heroId: 7,
            spellbook: {
              ...drawBook(random),
              inCombat: next(3) > 0,
              mana: 40,
              page: next(3),
              pages: 3,
              school: pick([-1, 0, 1]),
              readOnly: false,
              spells,
            },
          })
        },
        broken: () => {
          for (const image of [...stage.querySelectorAll('.spell-icon')])
            if (next(2)) send(image, 'error')
          note()
        },
        cast: () => {
          click('[data-cast-spell]')()
          update({ ...state, mode: 'battle', heroMana: 39 })
          inMode('spellbook')()
          change({ mana: 39 })
        },
        turnedOff: () =>
          change({
            spells: spells.map((spell) => ({ ...spell, enabled: false })),
          }),
        poor: () => change({ mana: 1 }),
        begin: click('[data-cast-spell]'),
        leave: inMode('map'),
        fight: inMode('battle'),
        back: inMode('spellbook'),
        reuse: click('[data-reuse]'),
        sort: only(5),
        page: () => change({ page: next(4), spells: spells.slice(7) }),
        school: () =>
          change({ school: pick([-1, 0, 1, 2, 3]), spells: spells.slice(6) }),
        context: () =>
          change({
            inCombat: false,
            combatSpells: pick([true, false]),
            spells: spells.slice(6),
          }),
        swap: click('[data-spell-context][aria-pressed=false]'),
        browse: click('[data-spell-context]'),
        found: async () => {
          click('[data-reuse]')()
          await settle()
          answer()
          await settle()
          note()
        },
        scroll: () => {
          if (list()) list().scrollTop = 40
          update(structuredClone(state))
          press()
        },
        menu: () => {
          const [...menus] = stage.querySelectorAll('select')
          for (const menu of menus) {
            menu.value = pick([...menu.options]).value
            send(menu, 'change')
          }
          note()
        },
      }
      if (script) {
        for (const name of script) await scenes[name]()
        spellbook.update({ mode: 'map' })
        await releaseScreen(address)
        return
      }
      open()
      await takeSteps(8, random, [
        open,
        press,
        press,
        press,
        click('[data-cast-spell]'),
        cast,
        cast,
        cast,
        answer,
        answer,
        () => list() && (list().scrollTop = 1 + next(90)),
        () => list() && (list().scrollTop = 1 + next(90)),
        findPage,
        findPage,
        findPage,
        click('[data-spell-context]'),
        reuse,
        reuse,
        reuse,
        click('[data-reuse]'),
        click('[data-reuse]'),
        () => change({ page: next(3) }),
        () => change({ school: pick([-1, 0, 1, 2, 3]) }),
        () => change({ combatSpells: pick([true, false]) }),
        () => change({ mana: pick([1, 10, 40]) }),
        () => update(structuredClone(state)),
        () => {
          const image = stage.querySelector(pick(['.spell-icon', 'img']))
          if (image) send(image, 'error')
          note()
        },
        () => {
          const button = document.createElement('button')
          const { name, value } = pick([
            { name: 'school', value: '2' },
            { name: 'page', value: '1' },
            { name: 'spell', value: '999' },
          ])
          button.dataset[name] = value
          stage.querySelector('.mobile-spellbook')?.append(button)
          button.click()
          note()
        },
        () => next(3) || update({ mode: pick(['map', 'battle']) }),
      ])
      spellbook.update({ mode: 'map' })
      localStorage.clear()
      await releaseScreen(address)
    },
  )
}

export default function* spellbookCases() {
  for (let seed = 1; seed <= 20; seed++)
    for (const [name, script] of Object.entries(scripts))
      yield [
        `series ${name} ${seed}`,
        (module, address) => play(module, seed, address, script),
      ]
  yield* series(100, play)
}
