import { combinations, oddValues } from '../inputs.mjs'

export default function* cheatCodeCases() {
  yield ['cheatCodes', (module) => module.cheatCodes]
  const values = [true, false, undefined, null, 0, 'yes']
  const names = ['Orrin', '', undefined, null]
  const states = combinations({
    cheatReady: values,
    cheatsAllowed: values,
    heroName: names,
    townName: names,
    selectedTownName: names,
  })
  for (const state of [undefined, null, ...states])
    for (const target of ['hero', 'town', 'player', undefined])
      yield [
        JSON.stringify([target, state]),
        (module) => module.unavailableReason({ target }, state),
      ]
  for (const cheat of oddValues)
    yield [
      String(cheat),
      (module) =>
        module.unavailableReason(cheat, {
          cheatReady: true,
          cheatsAllowed: true,
        }),
    ]
}
