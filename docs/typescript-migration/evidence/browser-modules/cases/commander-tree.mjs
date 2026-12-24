import { finishRendering } from '../dialog-inputs.mjs'
import { describe, onStage, releaseScreen, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { createClock } from '../virtual-clock.mjs'

const pairs = [
  [0, 1],
  [2, 3],
  [4, 5],
  [1, 4],
  [2, 9],
]

function createTree({ next, pick }) {
  const skills = [0, 1, 2, 3, 4, 5, 7].map((id) => ({
    id,
    name: `Skill ${id} & <b>`,
    rank: next(6),
    selectable: next(3) === 0,
  }))
  const abilities = pairs.map((requires, index) => ({
    id: pick([20, 30]) + index,
    name: pick([undefined, '', 'Ability & <b>']),
    description: pick([
      undefined,
      '',
      'Only line & <b>',
      '{Title}\nFirst\n\nSecond',
    ]),
    requires,
    learned: next(3) === 0,
    selectable: next(3) === 0,
  }))
  return {
    skills: pick([skills, skills, skills.slice(0, 3)]),
    abilities: pick([abilities, abilities, []]),
    maxRank: 5,
    masterRank: pick([3, 5]),
    selectedSkill: pick([undefined, null, 2, 20, 31]),
  }
}

const createOptions = ({ pick }, journal) => ({
  filter: pick([undefined, null, null, 1, 2, 9]),
  expanded: pick([undefined, null, [], [20, 31]]),
  masteryOpen: pick([undefined, true, false]),
  ...pick([
    {},
    {
      onFilter: (skill) => journal.push(['filter', skill]),
      onSelect: (choice) => journal.push(['select', choice]),
    },
  ]),
})

async function play(module, seed, address) {
  const random = createRandom(seed)
  const journal = []
  const clock = createClock()
  const restore = clock.install({
    requestAnimationFrame: (action) => clock.plan(16, action),
  })
  speak(random)
  try {
    return await onStage('', async (stage) => {
      const tree = createTree(random)
      const options = random.pick([
        [],
        [createOptions(random, journal)],
        [createOptions(random, journal)],
      ])
      const root = module.renderCommanderTree(tree, [], ...options)
      stage.append(root)
      await finishRendering()
      journal.push(describe(stage))
      for (const button of root.querySelectorAll('[data-tree-choose]'))
        button.click()
      const field = root.querySelector('[data-tree-filter]')
      for (const option of field.options) {
        field.value = option.value
        field.dispatchEvent(new Event('change', { bubbles: true }))
      }
      for (const ability of root.querySelectorAll('[data-tree-ability]')) {
        ability.open = random.next(3) > 0
        ability.dispatchEvent(new Event('toggle'))
        await finishRendering()
        journal.push(
          [...root.querySelectorAll('[data-tree-ability]')].map(
            ({ open, dataset }) => [open, dataset.treeAbility, dataset.status],
          ),
        )
      }
      await clock.runUntil(1000)
      journal.push(describe(stage))
      return journal
    })
  } finally {
    restore()
    await releaseScreen(address)
  }
}

export default function* commanderTreeCases() {
  const random = createRandom(11)
  for (let index = 0; index < 200; index++) {
    const tree = createTree(random)
    yield [
      `states ${index}`,
      (module) =>
        tree.abilities.map((ability) =>
          module.commanderAbilityState(ability, tree),
        ),
    ]
  }
  for (let seed = 1; seed <= 250; seed++)
    yield [`series ${seed}`, (module, address) => play(module, seed, address)]
}
