interface HenchmenContract {
  enabled: boolean
  status: string
  blocks: { source: { codeSha256: string }; status: string }[]
  unresolved: string[]
  nativeRules: string
  nativeConfiguration: { file: string }
  defaults: Record<string, string>
}

export function buildHenchmenContract(projectRoot?: string): HenchmenContract
export function verifyHenchmenContract(projectRoot?: string): HenchmenContract
