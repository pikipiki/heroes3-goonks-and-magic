import { oddValues } from '../inputs.mjs'

export default function* spellSchoolCases() {
  yield [
    'order',
    (module) => [module.spellSchoolIds, Object.isFrozen(module.spellSchoolIds)],
  ]
  for (const school of [...oddValues, 3, 4, -2, '0', '-1'])
    yield [`school ${school}`, (module) => module.spellSchoolIndex(school)]
}
