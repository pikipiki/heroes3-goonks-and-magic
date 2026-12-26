import { oddValues, warmingCase } from '../inputs.mjs'

export default function* setupIconCases() {
  for (const level of [...oddValues, 3, 4, 5, 99, 2.5, {}, [2]])
    yield [String(level), (module) => module.difficultyIcon(level)]
  yield warmingCase('warmSetupChoiceIcons')
}
