interface ArchiveHeader {
  name: string
  compressed?: boolean
  offset?: number
  size?: number
  corrupt?: Buffer
}

export type ArchiveEntry = ArchiveHeader &
  ({ raw: Buffer } | (Record<'data', string> & { raw?: undefined }))
