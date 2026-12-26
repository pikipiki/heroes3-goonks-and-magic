import { createRandom, oddValues } from '../inputs.mjs'

export default function* gameTextCases() {
  const random = createRandom(1)
  const values = [...oddValues, {}, [], ['{x}'], 12n, Symbol('text')]
  for (const value of values)
    yield [String(value), (module) => module.plainGameText(value)]
  for (let index = 0; index < 20000; index++) {
    const text = random.text('{}{}ab \n', 14)
    yield [text, (module) => module.plainGameText(text)]
  }
}
