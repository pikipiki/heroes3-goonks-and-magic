interface StoredFile {
  readonly isDir?: boolean
  readonly length?: number
}

export declare function opfsList(
  root: string,
): Promise<Readonly<Record<string, StoredFile>>>
export declare function opfsWrite(
  root: string,
  path: string,
  offset: number,
  contents: Uint8Array,
  fileSize: number,
): Promise<number>
export declare function opfsUnlink(root: string, path: string): Promise<unknown>
export declare function opfsFlush(root: string): Promise<unknown>
