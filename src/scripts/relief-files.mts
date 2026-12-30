const RELIEF_FOLDER = 'web/relief/'

export function isReliefFile(servedFile: string): boolean {
  return servedFile.startsWith(RELIEF_FOLDER)
}
