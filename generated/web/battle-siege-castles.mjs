const LOWER_WALL_PIECE = 11
const UPPER_WALL_PIECE = 12
const TOLERANCE = 2
const WALL_PLACES = {
  castle: [
    [512, 347],
    [489, 79],
  ],
  conflux: [
    [509, 346],
    [490, 97],
  ],
  dungeon: [
    [522, 306],
    [494, 53],
  ],
  fortress: [
    [522, 382],
    [508, 130],
  ],
  inferno: [
    [522, 376],
    [502, 92],
  ],
  necropolis: [
    [509, 372],
    [504, 97],
  ],
  rampart: [
    [510, 364],
    [492, 103],
  ],
  stronghold: [
    [511, 380],
    [499, 107],
  ],
  tower: [
    [517, 365],
    [514, 79],
  ],
}
const CASTLE_NAMES = [
  'castle',
  'rampart',
  'tower',
  'inferno',
  'necropolis',
  'dungeon',
  'stronghold',
  'fortress',
  'conflux',
]
function isAt(piece, [across, down]) {
  if (piece?.x === undefined || piece.y === undefined) {
    return false
  }
  return Math.hypot(piece.x - across, piece.y - down) < TOLERANCE
}
export function castleNameOf(pieces) {
  const lower = pieces.find(({ index }) => index === LOWER_WALL_PIECE)
  const upper = pieces.find(({ index }) => index === UPPER_WALL_PIECE)
  const known = CASTLE_NAMES.find((name) => {
    const [lowerPlace, upperPlace] = WALL_PLACES[name]
    return isAt(lower, lowerPlace) && isAt(upper, upperPlace)
  })
  return known ?? 'castle'
}
