import { createRandom, oddValues, sample } from '../../inputs.mjs'

const texts = [...oddValues, 'Attack', '<b>"&\'</b>']
const flags = [true, false, undefined, null, 0, 1, '']

function draw(module, seed) {
  const random = createRandom(seed)
  const createTab = () =>
    sample(
      {
        label: texts,
        html: [undefined, null, '', '<i>Two</i>'],
        attributes: [undefined, null, '', 'data-tab="1"'],
        selected: flags,
      },
      random,
    )
  const settings = sample(
    {
      className: texts,
      label: texts,
      landscapeOnly: flags,
      indicatorSide: texts,
      horizontal: flags,
    },
    random,
  )
  const items = Array.from({ length: random.next(5) }, createTab)
  return module.verticalTabsMarkup(
    random.next(8) ? { ...settings, items } : settings,
  )
}

export default function* verticalTabsCases() {
  yield ['defaults', (module) => module.verticalTabsMarkup()]
  yield ['null', (module) => module.verticalTabsMarkup(null)]
  yield ['null items', (module) => module.verticalTabsMarkup({ items: null })]
  for (let seed = 1; seed <= 1500; seed++)
    yield [`series ${seed}`, (module) => draw(module, seed)]
}
