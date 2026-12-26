import { localeSession } from '../../../../../generated/web/locale-state.mjs'
import { createRandom, oddValues } from '../inputs.mjs'
import { openPage, stableMarkup } from '../page-fixture.mjs'
import { settle } from '../virtual-clock.mjs'

const modes =
  'map town fort hero battle menu load lobby campaign connecting dialog'.split(
    ' ',
  )
const days = [1, 2, 6, 7, 8, 13, 14, 28, 29, 56, 57, 200]
const resources = [
  Array(7).fill(1),
  Array(8).fill(1),
  Array(6).fill(1),
  null,
  undefined,
]

async function play(module, seed) {
  const random = createRandom(seed)
  const page = openPage('<main><header class="mobile-top"></header></main>', {
    getComputedStyle: () => ({}),
  })
  const root = page.document.querySelector('main')
  const journal = []
  const saved = localeSession.language
  try {
    const update = module.createGameCalendar(root)
    let calendar = null
    for (let step = 0; step < 12; step++) {
      localeSession.language = random.pick(['fr', 'en'])
      const state = {
        mode: random.pick([...modes.slice(0, 4), ...modes, undefined]),
        day: random.next(8) ? random.pick(days) : random.pick(oddValues),
        resources: random.next(6) ? resources[0] : random.pick(resources),
        townName: random.pick([undefined, '', 'Goonkville', '<b>']),
      }
      const expanded = random.pick([true, false, undefined])
      const result = update(state, expanded)
      const shown = root.querySelector('button')
      journal.push(result, stableMarkup(root), shown?.title, shown === calendar)
      calendar = shown
    }
    return [journal, page.failures]
  } finally {
    localeSession.language = saved
    page.close()
    await settle()
  }
}

export default function* gameCalendarCases() {
  for (const day of [...oddValues, 1.0001])
    yield [`day ${String(day)}`, (module) => module.gameDate(day)]
  for (let day = -10; day < 1000; day++)
    yield [`date ${day}`, (module) => module.gameDate(day)]
  for (const mode of [...modes, undefined, null])
    yield [
      `recruits ${mode}`,
      (module) => module.canViewWeeklyRecruits({ mode }),
    ]
  for (let seed = 1; seed <= 400; seed++)
    yield [`calendar ${seed}`, (module) => play(module, seed)]
}
