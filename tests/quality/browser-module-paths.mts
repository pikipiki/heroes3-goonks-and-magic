const SOURCE_PATH = /^src\/(browser|scripts)\/(.+)(?<!\.d|\.types)\.mts$/u

export function isBrowserSource(source: string): boolean {
  return SOURCE_PATH.test(source)
}

function replaceSourcePath(
  _whole: string,
  family: string,
  name: string,
): string {
  const folder = family === 'browser' ? 'web' : 'scripts'

  return `${folder}/${name}.mjs`
}

export function servedModule(source: string): string {
  return source.replace(SOURCE_PATH, replaceSourcePath)
}

export function storedModule(source: string, generatedWeb: boolean): string {
  const served = servedModule(source)
  const isGeneratedWebModule = generatedWeb && served.startsWith('web/')

  return isGeneratedWebModule ? `generated/${served}` : served
}
