import '../../dom-environment.mjs'
import { speak } from '../../dom-inputs.mjs'
import { createRandom, oddValues, sample } from '../../inputs.mjs'

const skillIds = [...oddValues, 3, 4, 5, 6, 99]
const texts = [undefined, null, '', 'Attack', '<b>"&\'</b>', 0, 7]
const flags = [true, false, undefined, null, 0, 1]
const served = (value, address) =>
  String(value).replaceAll(new URL('..', address).href, 'served:')

function describeIcon(image, address) {
  return [
    served(image.outerHTML, address),
    image.width,
    image.height,
    image.alt,
  ]
}

export default function* commanderSkillCases() {
  for (const skill of skillIds) {
    yield [
      `art ${String(skill)}`,
      (module, address) => served(module.commanderSkillArt(skill), address),
    ]
    for (const options of [undefined, {}, { size: 32 }, { size: null }, null])
      yield [
        `icon ${String(skill)} ${JSON.stringify(options)}`,
        (module, address) =>
          describeIcon(
            module.createCommanderSkillIcon(skill, options),
            address,
          ),
      ]
  }
  yield ['no choice', (module) => module.commanderChoiceMarkup([], -1)]
  yield ['no list', (module) => module.commanderChoiceMarkup(undefined, 0)]
  yield ['no entry', (module) => module.commanderChoiceMarkup([null], 0)]
  for (let seed = 1; seed <= 1500; seed++)
    yield [
      `choices ${seed}`,
      (module, address) => {
        const random = createRandom(seed)
        speak(random)
        const choices = Array.from({ length: random.next(5) }, () =>
          sample(
            {
              skillId: skillIds,
              label: texts,
              inspectable: flags,
              selectable: flags,
            },
            random,
          ),
        )
        const selected = random.pick([-1, 0, 1, 2, 4, undefined, null])
        return served(module.commanderChoiceMarkup(choices, selected), address)
      },
    ]
}
