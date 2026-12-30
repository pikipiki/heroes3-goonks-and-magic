const RELIEF_FOLDER = 'web/relief/'
export function isReliefFile(servedFile) {
  return servedFile.startsWith(RELIEF_FOLDER)
}
