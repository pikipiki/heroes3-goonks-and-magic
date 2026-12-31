import type { ObstacleKind } from './battle-obstacle-kinds.types.mjs'
import type { BattleObstacle } from './engine/engine-battle-obstacles.types.mjs'

const WHOLE_OBJECTS = new Set([
  'OBDINO1',
  'OBDINO3',
  'OBSKEL1',
  'OBSKEL2',
  'OBBDT01',
  'OBDRK01',
  'OBDRK03',
  'OBDTS04',
  'OBDSS17',
  'OBGLG01',
  'OBGST01',
  'OBGRS02',
  'OBSNS04',
  'OBSNS05',
  'OBSNS07',
  'OBRGS01',
  'OBRGS03',
  'OBLVS02',
  'OBBTS04',
  'OBBHS02',
  'OBBHS14B',
  'OBLPS00',
  'OBLPS01',
  'OBLPS03',
  'OBRLL00',
  'OBFFL00',
])
const LONG_OBJECTS = new Set([
  'OBDTS14',
  'OBDTS15',
  'OBDSS02',
  'OBRGS02',
  'OBRGS04',
  'OBRGS05',
  'OBLPS02',
  'OBSNS02',
  'OBSWS02',
  'OBDTL02',
  'OBDTL03',
  'OBDTL04',
  'OBDTL06',
  'OBDTL10',
  'OBGRL01',
  'OBGRL02',
  'OBSNL01',
  'OBSNL14',
  'OBSWL14',
  'OBSWL15',
  'OBLVL01',
  'OBLVL02',
  'OBRGL01',
  'OBRGL04',
  'OBRGL05',
  'OBBHL02',
  'OBBHL03',
  'OBBHL05',
  'OBBHL06',
  'OBBHL14',
  'OBBHL16',
  'OBLPL00',
])

function plainName(name: string): string {
  const [file = ''] = name.split('/').slice(-1)
  const [plain = ''] = file.split('.')

  return plain.toUpperCase()
}

export function obstacleKind({
  name,
  isForeground,
}: BattleObstacle): ObstacleKind {
  const plain = plainName(name)

  if (LONG_OBJECTS.has(plain)) {
    return 'sliced'
  }

  const isStanding = isForeground || WHOLE_OBJECTS.has(plain)

  return isStanding ? 'whole' : 'flat'
}
