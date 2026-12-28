export const TEMPORARY_STARTUP_INPUT =
  'src/scripts/catalogues/temporary-startup-reads.json'
export const TEMPORARY_STARTUP_OUTPUT = 'generated/web/temporary-startup.mjs'
function isAssetRead(candidate) {
  if (!Array.isArray(candidate) || candidate.length !== 2) {
    return false
  }
  const path = candidate[0]
  const offset = candidate[1]
  const hasPath = typeof path === 'string' && path.length > 0
  const hasOffset = typeof offset === 'number' && Number.isSafeInteger(offset)
  const offsetIsValid = hasOffset && offset >= 0
  return hasPath && offsetIsValid
}
function isReadList(candidate) {
  return Array.isArray(candidate) && candidate.every(isAssetRead)
}
export function emitTemporaryStartupCatalogue(candidate) {
  const isRecord = typeof candidate === 'object' && candidate !== null
  if (!isRecord) {
    throw new Error('Temporary startup catalogue must be an object')
  }
  const hasLists = 'startupReads' in candidate && 'gameplayReads' in candidate
  if (!hasLists) {
    throw new Error(
      'Temporary startup catalogue must contain startup and gameplay reads',
    )
  }
  const { startupReads, gameplayReads } = candidate
  if (!isReadList(startupReads) || !isReadList(gameplayReads)) {
    throw new Error('Temporary startup reads must be [path, offset] pairs')
  }
  const startup = JSON.stringify(startupReads)
  const gameplay = JSON.stringify(gameplayReads)
  return `export default ${startup};\nexport const gameplayReads = ${gameplay};\n`
}
