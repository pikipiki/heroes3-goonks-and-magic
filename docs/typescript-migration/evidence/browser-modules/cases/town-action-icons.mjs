import { oddValues, warmingCase } from '../inputs.mjs'

const keys =
  'hall armies build heroes market guild ballista ammo tent ammoCart core:firstAidTent first-aid TENT cartography'.split(
    ' ',
  )

export default function* townActionIconCases() {
  for (const key of [...keys, ...oddValues]) {
    yield [`action ${key}`, (module) => module.townActionIcon(key)]
    yield [`machine ${key}`, (module) => module.townWarMachineIcon({ key })]
  }
  for (const machine of [undefined, null, {}])
    yield [String(machine), (module) => module.townWarMachineIcon(machine)]
  yield warmingCase('warmTownActionIcons')
}
