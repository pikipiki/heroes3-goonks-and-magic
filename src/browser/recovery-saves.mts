import { required } from './required-value.mjs'

import type { SaveDirectory } from './recovery-saves.types.mjs'

export interface SaveFiles {
  readonly readdir: (path: string) => readonly string[]
  readonly stat: (path: string) => {
    readonly size: number
    readonly mtime: Date | number
  }
}

export interface LocalSave {
  readonly name: string
  readonly modified: number
}

export interface SaveEntry {
  readonly index: number
  readonly file?: string
  readonly name?: string
  readonly scenario?: string
}

const saveRoot = '/home/web_user/.local/share/vcmi/Saves'
const saveExtension = /\.vsgm1$/i

const saveName = (value: string | undefined) =>
  (value || '')
    .replace(/\\/g, '/')
    .replace(/^.*\//s, '')
    .replace(saveExtension, '')
    .toLowerCase()

export function listLocalSaves(files: SaveDirectory | undefined): LocalSave[] {
  if (!files) return []

  const describe = (name: string) => {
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

export const findSave = (
  candidates: readonly Pick<LocalSave, 'name'>[],
  maps: readonly SaveEntry[] | undefined,
): SaveEntry | undefined =>
  candidates
    .map(({ name }) =>
      (maps || []).find((entry) => saveName(entry.file || entry.name) === name),
    )
    .find((entry) => entry !== undefined)
