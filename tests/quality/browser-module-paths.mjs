const sourcePath = /^src\/browser\/(.+)(?<!\.d)\.mts$/u

export const isBrowserSource = (path) => sourcePath.test(path)

export const servedModule = (source) => source.replace(sourcePath, 'web/$1.mjs')
