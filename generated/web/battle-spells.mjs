const SPELL_KIND = 'spell'
const NO_MAGIC = { spell: undefined, strike: undefined }
function targetPlaces({ targets = [] }, sprites) {
  return targets.map((target) => {
    const { x: across, y: away, stackId } = target
    const seen = sprites.find(({ bounds }) => bounds.stackId === stackId)
    return seen?.place ?? { x: across, y: away }
  })
}
function castOf(camera, places) {
  const { kind, label = '', destination } = camera
  if (kind !== SPELL_KIND) {
    return undefined
  }
  return { name: label, centre: destination, places }
}
export function createBattleSpells() {
  let sequence
  let spell
  function forget() {
    sequence = undefined
    spell = undefined
  }
  function follow({ state, sprites }) {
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
