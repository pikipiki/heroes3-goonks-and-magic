type NativeString = string | { externalStringReference: number }

interface NativeField {
  key: NativeString
  node: NativeNode
}

type NativeNode = {
  scope: NativeString
  override: boolean
} & (
  | { type: 0; value: null }
  | { type: 1; value: boolean }
  | { type: 2; value: number }
  | { type: 3; value: NativeString }
  | { type: 4; value: NativeNode[] }
  | { type: 5; value: NativeField[] }
  | { type: 6; value: number }
)

interface NativeSubtree {
  node: NativeNode
  offset: number
  end: number
  nodes: number
}

interface BannerRecord {
  id: NativeString
  count: number
  creature: NativeString
  enabled: boolean
}

export function nativeJsonSubtree(
  bytes: Uint8Array,
  name: string,
): NativeSubtree

export function nativeJsonField(node: NativeNode, name: string): NativeNode

export function nativeBannerRecords(bytes: Uint8Array): BannerRecord[]
