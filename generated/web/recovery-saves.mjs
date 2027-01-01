import { required } from './required-value.mjs'
const saveRoot = '/home/web_user/.local/share/vcmi/Saves'
const saveExtension = /\.vsgm1$/i
const saveName = (value) =>
  (value || '')
    .replace(/\\/g, '/')
    .replace(/^.*\//s, '')
    .replace(saveExtension, '')
    .toLowerCase()
export function listLocalSaves(files) {
  if (!files) return []
  const describe = (name) => {
    try {
      const metadata = files.stat?.(`${saveRoot}/${name}`)
      const { size, mtime } = required(metadata, 'save metadata')
      return size > 0
        ? [{ name: saveName(name), modified: Number(mtime) || 0 }]
        : []
    } catch {
      return []
    }
  }
  try {
    return files
      .readdir(saveRoot)
      .filter((name) => saveExtension.test(name))
      .flatMap(describe)
      .sort(
        (left, right) =>
          right.modified - left.modified || left.name.localeCompare(right.name),
      )
  } catch {
    return []
  }
}
export const findSave = (candidates, maps) =>
  candidates
    .map(({ name }) =>
      (maps || []).find((entry) => saveName(entry.file || entry.name) === name),
    )
    .find((entry) => entry !== undefined)
