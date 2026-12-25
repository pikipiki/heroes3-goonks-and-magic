import filesystem from 'node:fs'
import path from 'node:path'

export function copyPublicTree(source: string, destination: string) {
  const sourceStat = filesystem.statSync(source)
  if (
    filesystem
      .lstatSync(destination, { throwIfNoEntry: false })
      ?.isSymbolicLink()
  )
    filesystem.unlinkSync(destination)

  if (sourceStat.isDirectory()) {
    filesystem.mkdirSync(destination, { recursive: true })
    for (const name of filesystem.readdirSync(source))
      copyPublicTree(path.join(source, name), path.join(destination, name))
  } else if (sourceStat.isFile()) {
    filesystem.rmSync(destination, { force: true })
    filesystem.copyFileSync(source, destination)
  } else throw Error('Unsupported public source file: ' + source)
}

export function copyPublicWeb(repository: string, destination: string): void {
  const webSources = path.join(repository, 'web')
  const generatedSources = path.join(repository, 'generated', 'web')

  copyPublicTree(webSources, destination)

  if (filesystem.existsSync(generatedSources)) {
    copyGeneratedModules(generatedSources, destination)
  }
}

function copyGeneratedModules(source: string, destination: string): void {
  filesystem.mkdirSync(destination, { recursive: true })

  for (const entry of filesystem.readdirSync(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, entry.name)
    const destinationPath = path.join(destination, entry.name)

    if (entry.isDirectory()) {
      copyGeneratedModules(sourcePath, destinationPath)
    } else {
      if (!entry.isFile()) {
        throw Error('Unsupported generated web entry: ' + sourcePath)
      }

      filesystem.copyFileSync(
        sourcePath,
        destinationPath,
        filesystem.constants.COPYFILE_EXCL,
      )
    }
  }
}
