import { execFileSync } from 'node:child_process'
import type { Place, MapObject, Troop } from './native-services-map.types.mts'

const buildScript = `
import io, json, sys, zipfile
name, objects, water, main_hero, seats, town_owner = json.load(sys.stdin)
out = io.BytesIO()
with zipfile.ZipFile('maps/000-Goonk.vmap') as source, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as target:
    for entry in source.namelist():
        content = json.loads(source.read(entry))
        if entry == 'header.json':
            content['name'] = name
            content['players']['red']['mainHero'] = main_hero
            for color, player in content['players'].items():
                player['canPlay'] = seats.get(color, player['canPlay'])
            content['players']['red']['allowedFactions'] = {'anyOf': ['core:castle']}
        if entry in ('english.json', 'french.json'):
            content['mapName'] = name
        if entry == 'objects.json':
            enemy = next(item for item in content if item['instanceName'] == 'enemyTown')
            enemy['options']['owner'] = town_owner
            content = [*objects, enemy]
        if entry == 'surface_terrain.json':
            for column, row in water:
                content[row][column] = 'wt0_'
        target.writestr(entry, json.dumps(content))
sys.stdout.buffer.write(out.getvalue())
`
const everySide = ['+++', '+-+', '+++']

export const place = (
  type: string,
  subtype: string,
  [column, row]: [number, number],
  options: Record<string, unknown> = {},
  look?: Record<string, unknown>,
): Place => ({
  type: `core:${type}`,
  subtype,
  instanceName: `${type}_${column}_${row}`,
  x: column,
  y: row,
  l: 0,
  template: { mask: ['A'], visitableFrom: everySide, ...look },
  options,
})

export const placeHero = (
  type: string,
  [column, row]: [number, number],
  options?: Record<string, unknown>,
): Place =>
  place(
    'hero',
    'core:knight',
    [column + 1, row],
    { owner: 'red', type: `core:${type}`, ...options },
    { animation: 'AH00_E.DEF', mask: ['AV'] },
  )

export const placeTown = (
  buildings: readonly string[],
  guildSpells: readonly string[] = [],
): Place =>
  place(
    'town',
    'core:castle',
    [9, 9],
    {
      owner: 'red',
      obligatorySpells: guildSpells.map((spell) => `core:${spell}`),
      buildings: { allOf: buildings.map((building) => `core:${building}`) },
    },
    {
      animation: 'AVCCAST0.DEF',
      mask: ['VVVVVV', 'VVBBVV', 'VBBBBV', 'VBBBAV'],
    },
  )

export const troops = (...army: [string, number][]): Troop[] =>
  army.map(([creature, amount]) => ({ type: `core:${creature}`, amount }))

export function buildServicesMap(
  name: string,
  objects: readonly MapObject[],
  water: [number, number][] = [],
  seats: Record<string, unknown> = {},
  townOwner: string = 'blue',
): Buffer {
  const hero = objects.find(({ type }) => type === 'core:hero')
  if (hero === undefined) {
    throw new Error('Missing hero')
  }

  const { instanceName } = hero

  return execFileSync('python3', ['-c', buildScript], {
    input: JSON.stringify([
      name,
      objects,
      water,
      instanceName,
      seats,
      townOwner,
    ]),
    maxBuffer: 1 << 26,
  })
}
