export interface ImagePipeline {
  metadata(): Promise<{ width: number; height: number }>
  extract(): ImagePipeline
  trim(): ImagePipeline
  resize(): ImagePipeline
  extend(): ImagePipeline
  composite(): ImagePipeline
  png(): ImagePipeline
  toBuffer(): Promise<Buffer>
  toFile(destination: string): Promise<void>
}

export type BuildingTable = Record<string, object | null>

export interface CastleFaction {
  castle: {
    index: number
    town: {
      siege: object
      structures: { hall: { id: number }; emptySlot: null }
      buildings: BuildingTable
    }
  }
}
