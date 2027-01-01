export type Shots = {
  state: string
  image: Buffer
  checks: string[]
}[]

export interface StoragePhrases {
  help: string
  link: string
  clear: string
  confirm: string
  cancel: string
  pending: RegExp
  unavailable: RegExp
}

export interface StorageImages {
  helpImage: Buffer
  confirmationImage: Buffer
  progressImage: Buffer
  unavailableImage: Buffer
}
