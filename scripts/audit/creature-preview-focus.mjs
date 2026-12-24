import filesystem from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const POSE_GROUPS = [0, 2, 12, 15, 18, 20, 21]
function collectPoses(unit, grouped, hashes) {
  if (unit.error || !unit.nativeCrops?.length)
    throw Error('Missing measured poses for ' + unit.key)
  const key = unit.animation.toUpperCase()
  const poses = grouped.get(key) || new Map()
  for (const pose of unit.nativeCrops) {
    if (
      pose.length !== 8 ||
      !pose.every(Number.isInteger) ||
      pose[4] <= 0 ||
      pose[5] <= 0
    )
      throw Error('Invalid crop for ' + unit.key)
    if (POSE_GROUPS.includes(pose[0])) poses.set(pose[0] + ':' + pose[1], pose)
  }
  grouped.set(key, poses)
  if (unit.frameHashes) hashes.set(key, unit.frameHashes)
}
function buildFocus(key, map, hashes) {
  const poses = [...map.values()].sort(
    (first, second) => first[0] - second[0] || first[1] - second[1],
  )
  const idle = poses.filter((pose) => pose[0] === 2)
  const basis = idle.length ? idle : poses.filter((pose) => pose[0] === 0)
  const [first] = basis
  if (!first) throw Error('Missing reference pose for ' + key)
  const reference = first.slice(2, 6)
  const centers = {}
  for (const [sequence, frame, , , , , centerX, centerY] of poses) {
    const group = centers[sequence] || (centers[sequence] = [])
    while (group.length <= frame) group.push(null)
    group[frame] = [centerX, centerY]
  }
  const draft = { reference, origin: first.slice(6, 8), centers }
  if (hashes.has(key)) draft.poseHashes = hashes.get(key)
  return draft
}
export function previewFocus(records) {
  const grouped = new Map()
  const hashes = new Map()
  for (const unit of records) collectPoses(unit, grouped, hashes)
  const focus = {}
  for (const [key, map] of [...grouped].sort(([first], [second]) =>
    first.localeCompare(second),
  )) {
    focus[key] = buildFocus(key, map, hashes)
  }
  return focus
}
export function referenceScale(entry, width = 100, height = 130) {
  const [, , bodyWidth = NaN, bodyHeight = NaN] = entry.reference
  return Math.min((width * 0.95) / bodyWidth, (height * 0.8) / bodyHeight)
}
const isAuditPart = (value) => typeof value === 'object' && value !== null
const isCatalog = (value) => typeof value === 'object' && value !== null
function readParts(input) {
  const parts = filesystem
    .readdirSync(input)
    .filter((name) => /^part-\d+\.json$/.test(name))
    .map((name) =>
      JSON.parse(filesystem.readFileSync(path.join(input, name), 'utf8')),
    )
  const complete = parts.filter(
    (part) =>
      isAuditPart(part) &&
      part.complete &&
      !part.errors.length &&
      !part.issues.length,
  )
  if (!parts.length || complete.length !== parts.length)
    throw Error('The offline audit must be complete and pass.')
  return complete
}
function readAnimated(input) {
  const catalog = JSON.parse(
    filesystem.readFileSync(path.join(input, 'catalog-0.json'), 'utf8'),
  )
  return isCatalog(catalog)
    ? catalog.creatures.filter(({ animated }) => animated)
    : []
}
function writeFocus(input, output) {
  if (!input || !output)
    throw Error('Usage: creature-preview-focus.mjs AUDIT_DIRECTORY OUTPUT_JSON')
  const records = readParts(input).flatMap(({ results }) => results)
  const catalog = readAnimated(input)
  const isMeasured = ({ key, animation }) =>
    records.some(
      (record) => record.key === key && record.animation === animation,
    )
  if (
    new Set(records.map(({ key }) => key)).size !== catalog.length ||
    !catalog.every(isMeasured)
  )
    throw Error('The audit does not cover the full animation catalog.')
  const focus = previewFocus(records)
  filesystem.writeFileSync(
    output,
    '{\n' +
      Object.entries(focus)
        .map(
          ([key, value]) => JSON.stringify(key) + ':' + JSON.stringify(value),
        )
        .join(',\n') +
      '\n}\n',
  )
  console.log(
    JSON.stringify({
      creatures: records.length,
      animations: Object.keys(focus).length,
      frames: records.reduce((sum, creature) => sum + creature.frames, 0),
      output,
    }),
  )
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const [input, output] = process.argv.slice(2)
  writeFocus(input, output)
}
