import { townBuildingNames } from '../../../../../web/town-building-names.mjs'
import { oddValues } from '../inputs.mjs'

const languages = ['fr', 'en', 'de', undefined]
const translate = (name, language) => `${name}:${language}`

export default function* townBuildingNameCases() {
  yield ['every name in order', (module) => module.townBuildingNames]
  const factions = [...Object.keys(townBuildingNames), 'unknown', undefined]
  const keys = new Set(
    Object.values(townBuildingNames).flatMap((names) => Object.keys(names)),
  )
  const known = Object.values(townBuildingNames.castle).slice(0, 12)
  for (const faction of factions)
    for (const key of [...keys, 'unknown'])
      yield [
        `${faction} ${key}`,
        (module) =>
          languages.flatMap((language) =>
            [undefined, '{Custom}', ...known.flatMap(Object.values)].flatMap(
              (name) =>
                [key, `core:${key}`, `a:b:${key}`, `${key}:`].map((path) => [
                  module.localizedTownBuildingName(
                    { key: path, name },
                    faction,
                    language,
                  ),
                  module.localizedTownBuildingName(
                    { key: path, name },
                    faction,
                    language,
                    translate,
                  ),
                ]),
            ),
          ),
      ]
  for (const value of oddValues)
    yield [
      `odd ${String(value)}`,
      (module) =>
        languages.map((language) => [
          module.localizedTownBuildingName(
            { key: value, name: value },
            'castle',
            language,
          ),
          module.localizedTownBuildingName(
            { key: 'tavern', name: value },
            'castle',
            language,
          ),
        ]),
    ]
}
