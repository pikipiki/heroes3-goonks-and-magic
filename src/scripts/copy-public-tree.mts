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
