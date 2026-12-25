const sourcePath = /^src\/(browser|scripts)\/(.+)(?<!\.d|\.types)\.mts$/u
const servedFolders = { browser: 'web', scripts: 'scripts' }

export const isBrowserSource = (path) => sourcePath.test(path)

export const servedModule = (source) =>
  source.replace(
    sourcePath,
    (_whole, family, name) => `${servedFolders[family]}/${name}.mjs`,
  )
