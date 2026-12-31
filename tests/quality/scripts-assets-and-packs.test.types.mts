import type { PackInput } from '../../scripts/asset-packs.mjs'
import type { AssetChunk } from '../../src/scripts/asset-packs.mts'

interface SinglePart extends PackInput {
  chunks: [AssetChunk]
}

export type PackingBatch = [
  unhashed: PackInput,
  first: SinglePart,
  duplicate: SinglePart,
  other: SinglePart,
  empty: PackInput,
  ignored: SinglePart,
]
