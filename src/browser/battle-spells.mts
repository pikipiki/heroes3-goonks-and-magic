import type { BattleCamera, BattlePoint } from './battle-state.mjs'
import type {
  BattleSpells,
  SeenBattle,
  ShownMagic,
} from './battle-spells.types.mjs'
import type { CastSpell } from './relief/contracts/spells.types.mjs'

const SPELL_KIND = 'spell'
const NO_MAGIC: ShownMagic = { spell: undefined, strike: undefined }

function targetPlaces(
  { targets = [] }: BattleCamera,
  sprites: SeenBattle['sprites'],
): readonly BattlePoint[] {
  return targets.map((target) => {
    const { x: across, y: away, stackId } = target
    const seen = sprites.find(({ bounds }) => bounds.stackId === stackId)

    return seen?.place ?? { x: across, y: away }
  })
}

function castOf(
  camera: BattleCamera,
  places: readonly BattlePoint[],
): CastSpell | undefined {
  const { kind, label = '', destination } = camera

  if (kind !== SPELL_KIND) {
    return undefined
  }

  return { name: label, centre: destination, places }
}

export function createBattleSpells(): BattleSpells {
  let sequence: number | undefined
  let spell: CastSpell | undefined

  function forget(): void {
    sequence = undefined
    spell = undefined
  }

  function follow({ state, sprites }: SeenBattle): ShownMagic {
    const { battleCamera: camera } = state

    if (!camera?.active) {
      forget()

      return NO_MAGIC
    }

    const places = targetPlaces(camera, sprites)

    if (camera.sequence !== sequence) {
      sequence = camera.sequence
      spell = castOf(camera, places)
    }

    const { actor, destination } = camera
    const isPlaced = places.length > 0 || !destination
    const strike = {
      start: actor ?? undefined,
      places: isPlaced ? places : [destination],
    }

    return { spell, strike }
  }

  return { forget, follow }
}
