export interface SoundOptions {
  source?: string
  maxEntryBytes?: number
}

export interface SoundEntry {
  name: string
  offset: number
  size: number
  index: number
}

export interface SoundArchive {
  source: string
  sha256: string
  names: string[]
  extract: (name: string) => Buffer
}

export interface SoundSource {
  file: string
  origin: 'TUM' | 'base'
  archive: SoundArchive
}

export interface SoundResolverOptions {
  baseSoundArchivePaths?: string[]
}

export interface BankSound {
  bytes: Buffer
  archive: string
  archiveSha256: string
  sha256: string
}

export type BankSoundResolver = (name: unknown) => BankSound
