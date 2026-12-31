interface ScriptFunction {
  functionName: string
  ranges?: { startOffset: number; endOffset: number }[]
}

export interface ScriptRecord {
  url: string
  scriptId: unknown
  functions?: ScriptFunction[] | undefined
}

export interface AnonymousProof {
  scriptId: string
  sha256: string
}
