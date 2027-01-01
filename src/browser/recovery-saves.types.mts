export interface SaveMetadata {
  readonly size: number
  readonly mtime: Date | number | string
}

export interface SaveDirectory {
  readonly readdir: (path: string) => readonly string[]
  readonly stat?: (path: string) => SaveMetadata | undefined
}
