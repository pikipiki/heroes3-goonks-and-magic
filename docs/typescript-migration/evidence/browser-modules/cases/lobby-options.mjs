import { describe, onStage, send, series, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { createClock } from '../virtual-clock.mjs'

const markup =
  '<button data-ui="begin">Begin</button><select id="mobile-faction-select"><option value="2">Tower</option><option value="5">Castle</option></select><div class="lobby-extra-options"></div>'
const drafts = [
  null,
  'null',
  '[4,2,108,1]',
  '[0,0,999,0]',
  '[12,"9",["72"],true]',
  '[{"toString":1},2,36,1]',
  '[3,2,36]',
  '{"length":5}',
  'bad-json',
]
const factions = [{ id: 2 }, { id: 5 }]

function createPlayers({ next, pick }) {
  if (!next(4)) return pick([undefined, []])
  return Array.from({ length: 1 + next(3) }, (_unused, color) => ({
    color: next(9) ? color : `${color}`,
    name: pick(['Red <One>', 'Blue "&\'', null, undefined]),
    faction: pick([-1, 1, 2, undefined]),
    factions: pick([
      undefined,
      [],
      [
        { id: 1, name: 'Castle' },
        { id: 2, name: '<i>Tower</i>' },
      ],
    ]),
    incomePercent: pick([undefined, null, 100, 85, 60]),
  }))
}

function createState({ next, pick }, sent) {
  const [players, humans, size, underground, faction] = sent.values ?? []
  const accepted = sent.values && next(5)
  const levels = underground ? 2 : 1
  const customMapOptions = accepted
    ? { players, humans, size, levels }
    : pick([
        undefined,
        null,
        { players, humans, size, levels: 3 },
        { players, humans, size: 1, levels },
        { players, humans: 9, size, levels },
        { players: 9, humans, size, levels },
      ])
  return {
    mode: pick([
      'lobby',
      'lobby',
      'lobby',
      'lobby',
      'lobby',
      'lobby',
      'menu',
      'dialog',
      'map',
      'town',
      'battle',
    ]),
    sessionState: pick([undefined, 2, 5, 6]),
    day: pick([undefined, undefined, 1]),
    heroId: pick([undefined, undefined, 7]),
    lobbyReady: !!next(8),
    lobbyHumanCount: pick([1, 1, 2, undefined]),
    selectedMap: pick([undefined, '', 'Map A', 'Map B']),
    maps: pick([
      undefined,
      [],
      [{ index: 4, name: 'Other' }],
      [
        { index: 1, name: 'Map B' },
        { index: 2, name: 'Map A' },
      ],
    ]),
    customMap: !!next(6),
    customMapOptions,
    factions: pick([undefined, factions, factions, factions.slice(0, 1)]),
    selectedFaction: next(3) ? faction : pick([2, 5, undefined]),
    difficulty: pick([1, 1, 1, 2, undefined, null]),
    wogOptions: next(5)
      ? sent.rules.slice()
      : pick([undefined, [0], [1, 1, 0], [0, 1, 1]]),
    players: createPlayers({ next, pick }),
  }
}

function openPage({ next, pick }) {
  sessionStorage.clear()
  const draft = pick(drafts)
  if (draft && next(2))
    sessionStorage.setItem('heroes-goonk.lobby-draft', draft)
  const search =
    draft && next(2) ? `?custom-game=${encodeURIComponent(draft)}` : ''
  history.replaceState(null, '', `/${search}`)
}

async function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const clock = createClock()
  const restore = clock.install({})
  const journal = []
  const note = (...event) => journal.push([clock.now, ...event])
  speak(random)
  openPage(random)
  try {
    return await onStage(markup, async (stage) => {
      const [begin, castle, extra] = stage.children
      if (!next(6)) castle.remove()
      if (!next(6)) extra.remove()
      const sent = { rules: pick([[0, 1, 0], [1, 1, 1], [0]]) }
      let state = {
        ...createState(random, sent),
        mode: 'lobby',
        lobbyReady: true,
      }
      const command = (action, ...values) => {
        note('command', action, ...values)
        if (action === 48) sent.values = values
        if (action === 109 && next(4)) sent.rules[values[0]] = values[1]
      }
      const lobby = module.createLobbyOptions({
        menu: stage,
        getState: () => state,
        command,
        onChange: (changed) => {
          note('change', changed === undefined, changed === state)
          lobby.update(changed || state, true)
        },
      })
      const observe = () => {
        note('observe', lobby.observe(state))
        lobby.update(state, !next(5))
      }
      const generate = () =>
        stage.querySelector('[data-custom-generate]')?.click()
      const steps = [
        ...Array.from({ length: 6 }, () => () => {
          state = createState(random, sent)
          observe()
        }),
        observe,
        generate,
        generate,
        generate,
        ...Array.from({ length: 3 }, () => () => {
          const fields = [...stage.querySelectorAll('select')]
          const field = pick(fields)
          if (!field) return
          field.selectedIndex = next(field.options.length)
          send(field, 'change')
        }),
        () => stage.querySelector('[data-custom-underground]')?.click(),
        () => lobby.abandon(),
        () => {
          begin.disabled = !next(4)
        },
        () => speak(random),
        () => stage.querySelector('.custom-game-options')?.remove(),
        () => clock.runUntil(clock.now + pick([1, 29999, 30000, 90000])),
      ]
      lobby.update(state)
      note(describe(stage))
      if (next(5)) generate()
      for (let step = 0; step < 24; step++) {
        await pick(steps)()
        note(lobby.pending, lobby.starting, lobby.error, describe(stage))
      }
      await clock.runUntil(clock.now + 200000)
      note(lobby.pending, lobby.error, sessionStorage.length, describe(stage))
      return journal
    })
  } finally {
    restore()
  }
}

export default () => series(400, play)
