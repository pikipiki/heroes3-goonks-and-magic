import { createRandom, oddValues, sample } from '../../inputs.mjs'

const texts = [...oddValues, 'Attack', '<b>"&\'</b>', 'two words', '5']
const flags = [true, false, undefined, null, 0, 1, '']
const optionFields = {
  value: texts,
  label: texts,
  selected: flags,
  disabled: flags,
}

function createOptions(random) {
  return Array.from({ length: random.next(4) }, () =>
    sample(optionFields, random),
  )
}

export default function* splitButtonCases() {
  yield ['defaults', (module) => module.splitButtonMarkup()]
  yield ['empty', (module) => module.splitButtonMarkup({})]
  yield ['null', (module) => module.splitButtonMarkup(null)]
  yield ['no list', (module) => module.splitButtonMarkup({ options: null })]
  yield ['no entry', (module) => module.splitButtonMarkup({ options: [null] })]
  const random = createRandom(21)
  for (let turn = 0; turn < 2000; turn++) {
    const settings = {
      ...sample(
        {
          className: texts,
          confirmHtml: texts,
          confirmAttributes: texts,
          selectAttributes: texts,
          menuLabel: texts,
          disabled: flags,
        },
        random,
      ),
      options: createOptions(random),
    }
    yield [`markup ${turn}`, (module) => module.splitButtonMarkup(settings)]
  }
}
