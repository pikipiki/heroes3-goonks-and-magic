import { describe, onStage, send, series } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'

const names = ['Île Étoilée', 'Grand Désert', 'Oddity', 'ÉTÉ', '<b>Sun</b>', '']
const queries = ['', '  ile ', 'd', 'ÉTÉ', 'absent', 'grand desert']
const sizes = [undefined, 36, 72, 108, 144, 180, 216, 252, 40, 0]

function createEntries({ next, pick }, list, journal, native) {
  return Array.from({ length: next(7) }, (_unused, index) => {
    const width = pick(sizes)
    const map = {
      width,
      height: next(4) ? width : pick(sizes),
      players: pick([undefined, 2, 3, 4, 8, 2.5]),
      castleChoices: pick([undefined, 0, 1, 3, -1]),
      humans: pick([undefined, 1, 2, 'two', 1.5]),
      humanCounts: pick([undefined, undefined, [], [1], [2, 1], [4, 3, 2]]),
    }
    const entry = {
      name: `${pick(names)}${index}`,
      map: next(6) ? map : undefined,
    }
    if (next(2))
      entry.showComposition = (humans) => journal.push([index, humans])
    if (native) {
      entry.row = document.createElement('li')
      entry.row.textContent = `${index} ${entry.name}`
      list.append(entry.row)
    }
    return entry
  })
}

function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const rows = pick([
    '<ul class="lobby-picker-grid"></ul>',
    '<div data-online-scenarios></div>',
  ])
  const markup = `<section><label>Search<input type="search"></label>${rows}</section>`
  return onStage(markup, (stage) => {
    const [root] = stage.children
    const search = root.querySelector('input')
    const list = root.children[1]
    const journal = []
    const options = pick([undefined, {}, { nativeResetClick: true }])
    const filters = module.mountScenarioFilters(root, options)
    const native = !!next(2)
    let entries = []
    const update = () => {
      if (!next(3)) {
        list.replaceChildren()
        entries = createEntries(random, list, journal, native)
      }
      const show = (matches) =>
        journal.push(matches.map(({ name, map }) => [name, map]))
      const choice = { french: !!next(2), enabled: !!next(6) }
      filters.update(entries, {
        ...(next(5) ? choice : {}),
        ...(native ? {} : { show }),
      })
    }
    const steps = [
      update,
      update,
      () => {
        search.value = pick(queries)
        send(search, 'input')
      },
      ...Array.from({ length: 4 }, () => () => {
        const fields = [...root.querySelectorAll('select')]
        if (!fields.length) return
        const field = pick(fields)
        field.selectedIndex = next(field.options.length)
        send(field, 'change')
      }),
      () => root.querySelector('[data-filter-reset]')?.click(),
      () => filters.clear(),
      () => {
        try {
          filters.reset()
        } catch (error) {
          journal.push(error.name)
        }
      },
      () => filters.setCatalogueLoading(!!next(2)),
      () =>
        journal.push(
          entries.map(({ map }) => filters.matchingHumans(map ?? {})),
        ),
      () => journal.push(filters.compositionFiltered),
    ]
    if (next(8)) update()
    for (let step = 0; step < 14; step++) {
      pick(steps)()
      journal.push(describe(stage))
    }
    return journal
  })
}

export default () => series(400, play)
