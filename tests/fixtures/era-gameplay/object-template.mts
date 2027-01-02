import { ObjectBridgeError } from './object-bridge-error.mts'
import type {
  ConvertedObject,
  TemplateFields,
  TemplateOptions,
  TemplateSource,
} from './object-template.types.mts'

const TERRAIN_NAMES = [
  'dirt',
  'sand',
  'grass',
  'snow',
  'swamp',
  'rough',
  'subterra',
  'lava',
  'water',
]
const LAND_COUNT = 8
const FULL_ACCESS = new Set([2, 3, 4, 5])
const DEFAULT_WIDTH = 8
const DEFAULT_HEIGHT = 6
const FIELD_COUNT = 9
const MAX_FIELD = 2147483647
const PRIORITY_SCALE = 100
const TILE_BITS = /^[01]{48}$/u
const TERRAIN_BITS = /^[01]{9}$/u

function integer(
  value: number | undefined,
  field: string,
  minimum = 0,
  maximum = MAX_FIELD,
): number {
  const valid = typeof value === 'number' && Number.isSafeInteger(value)
  if (!valid || value < minimum || value > maximum) {
    throw new ObjectBridgeError('INVALID_INTEGER', 'Invalid ' + field, {
      value,
    })
  }
  return value
}

function completeFields(fields: string[]): fields is TemplateFields {
  return fields.length === FIELD_COUNT
}

function parseFields(line: unknown): TemplateFields {
  if (typeof line !== 'string') {
    throw new ObjectBridgeError('INVALID_TEMPLATE', 'Template must be text')
  }
  const fields = line.trim().split(/\s+/u)
  if (completeFields(fields)) {
    const [animation, blocked, visitable, editor, terrain] = fields
    const tiles = TILE_BITS.test(blocked) && TILE_BITS.test(visitable)
    const terrains = TERRAIN_BITS.test(editor) && TERRAIN_BITS.test(terrain)
    const validMasks = tiles && terrains
    if (animation && validMasks) {
      return fields
    }
  }
  throw new ObjectBridgeError(
    'INVALID_TEMPLATE',
    'Expected H3 template: animation, 2x48 mask bits, 2x9 terrain bits, 4 integers',
    { line },
  )
}

function templateSource(
  line: string,
  maskBytes: Uint8Array | undefined,
): TemplateSource {
  let width = DEFAULT_WIDTH
  let height = DEFAULT_HEIGHT
  if (maskBytes !== undefined) {
    if (!(maskBytes instanceof Uint8Array) || maskBytes.length < 2) {
      throw new ObjectBridgeError(
        'INVALID_MSK',
        'MSK requires width and height bytes',
      )
    }
    width = integer(maskBytes[0], 'MSK width', 1, DEFAULT_WIDTH)
    height = integer(maskBytes[1], 'MSK height', 1, DEFAULT_HEIGHT)
  }
  const mskApplied = maskBytes !== undefined
  return { line, width, height, mskApplied }
}

function tile(
  line: string,
  index: number,
  blocked: boolean,
  visitable: boolean,
): string {
  if (visitable && !blocked) {
    throw new ObjectBridgeError(
      'UNREPRESENTABLE_MASK',
      'Native masks cannot preserve an unblocked visitable tile',
      { line, index },
    )
  }
  if (visitable) {
    return 'A'
  }
  return blocked ? 'B' : 'V'
}

function nativeMask(
  source: TemplateSource,
  blocked: string,
  visitable: string,
): string[] {
  const rows: string[] = []
  for (let vertical = source.height - 1; vertical >= 0; vertical--) {
    let row = ''
    for (let horizontal = source.width - 1; horizontal >= 0; horizontal--) {
      const index = vertical * DEFAULT_WIDTH + horizontal
      row += tile(
        source.line,
        index,
        blocked[index] === '0',
        visitable[index] === '1',
      )
    }
    rows.push(row)
  }
  return rows
}

export function convertObjectTemplate(
  line: string,
  {
    maskBytes,
    topVisitableObjectIds = [],
    animationPrefix = '',
  }: TemplateOptions = {},
): ConvertedObject {
  const [
    filename,
    blocked,
    visitable,
    editorTerrainBits,
    terrain,
    typeText,
    subtypeText,
    categoryText,
    priorityText,
  ] = parseFields(line)
  const objectType = integer(Number(typeText), 'objectType')
  const objectSubtype = integer(Number(subtypeText), 'objectSubtype')
  const category = integer(Number(categoryText), 'category')
  const priority = integer(Number(priorityText), 'priority')
  const source = templateSource(line, maskBytes)
  const mask = nativeMask(source, blocked, visitable)
  const allowedTerrains = TERRAIN_NAMES.filter(
    (name, index) => terrain[LAND_COUNT - index] === '1',
  )
  const anyLandTerrain =
    allowedTerrains.length >= LAND_COUNT && !allowedTerrains.includes('water')
  const allDirections =
    FULL_ACCESS.has(category) || topVisitableObjectIds.includes(objectType)
  const visitableFrom = allDirections
    ? ['+++', '+-+', '+++']
    : ['---', '+-+', '+++']
  const animation = animationPrefix + filename
  const zIndex = priority * PRIORITY_SCALE
  const template = {
    animation,
    mask,
    visitableFrom,
    ...(anyLandTerrain ? {} : { allowedTerrains }),
    zIndex,
  }
  return {
    objectType,
    objectSubtype,
    category,
    editorTerrainBits,
    template,
    source,
  }
}
