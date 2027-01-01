export interface ProgramSource {
  id: string
  sha256: string
  bytes: Buffer
  encoding?: string
  dialect?: 'auto' | 'wog358' | 'era3'
  bindings?: Record<string, number>
}

export interface EventSource extends ProgramSource {
  firstOccurrence: number
  eventIndex: number
}

export interface CaveSource extends ProgramSource {
  firstOccurrence: number
  offset: number
  length: number
}

interface CampaignMap {
  index: number
  member: string
  mapSha256: string
  header: unknown
  sources: EventSource[]
  map: Record<string, Buffer>
}

interface OriginalCampaign {
  name: string
  sha256: string
  header: { scenarios: { map: string; preconditions?: number[] }[] }
  maps: CampaignMap[]
}

export interface Operand {
  kind: string
  index?: Operand
  access: string
  number?: number
  name?: string
  text?: string
  offset?: number
  comparison?: string
  space?: string
  negate?: boolean
}

interface Predicate {
  flag?: number
  expected?: boolean
  left?: Operand
  right?: Operand
  comparison?: string
}

interface Statement {
  receiver: string
  selectors: Operand[]
  conditions: { any: Predicate[] }[]
  source: { sha256: string; line: number; offset: number; endOffset: number }
}

export interface Command extends Statement {
  operations: { code: string; args: Operand[] }[]
}

export interface Initializer extends Command {
  visibleBlocks: number
}

export interface Trigger extends Statement {
  kind: 'trigger' | 'post-trigger'
  commands: Command[]
}

export interface Program {
  schemaVersion: number
  functionArguments?: 'era3-integers'
  functionMetadata?: 'era3-integers'
  stringLocals?: 'era3-z-ascii'
  randomRanges?: 'era3-integers'
  sha256: string
  blocks: Trigger[]
  initializers: Initializer[]
}

interface MergeOptions {
  source?: string
  mapSha256?: string
  dialect?: ProgramSource['dialect']
}

interface MergedProgram extends Program {
  source?: string
  mapSha256?: string
  sources: {
    id: string
    sha256: string
    firstOccurrence?: number
    eventIndex?: number
  }[]
}

interface InMemorySource {
  id: string
  bytes: Buffer
  sha256?: never
}

interface InMemoryProgram extends Program {
  source?: string
  mapSha256?: string
  sources: { id: string; sha256: undefined }[]
}

interface CaveProgram extends Program {
  source: string
  mapSha256: string
  sources: Omit<CaveSource, 'bytes'>[]
}

export const pinnedCampaignFiles: Readonly<Record<string, string>>
export function sha256(bytes: Uint8Array | string): string
export function readZip(bytes: Buffer): Record<string, Buffer>
export function extractCaveScripts(bytes: Buffer): CaveSource[]
export function mergePrograms(
  sources: ProgramSource[],
  options?: MergeOptions,
): MergedProgram
export function mergePrograms(
  sources: InMemorySource[],
  options?: MergeOptions,
): InMemoryProgram
export function compileCaveFile(file?: string): CaveProgram
export function readOriginalCampaign(file: string): OriginalCampaign
