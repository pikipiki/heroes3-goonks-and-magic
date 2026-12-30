export interface ImageChain {
  png(): ImageChain
  toFile(destination: string): Promise<void>
}
export interface LodEntry {
  name: string
  bytes: string | Buffer
  compress?: boolean
  reportedSize?: number
}
export interface SoundEntry {
  name: string
  bytes: Buffer
  offset?: number
  length?: number
}
