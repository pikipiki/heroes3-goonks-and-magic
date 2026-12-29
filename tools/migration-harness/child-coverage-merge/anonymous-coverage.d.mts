interface AnonymousScript {
  url: ''
}

interface AnonymousRecord {
  scriptId: string
  sha256: string
}

export function anonymousProof<Script extends AnonymousScript>(
  scripts: readonly [Script, ...unknown[]],
  hasBoundLintContext: true,
): [AnonymousRecord, ...AnonymousRecord[]]
export function anonymousProof(
  scripts: readonly unknown[],
  hasBoundLintContext: boolean,
): AnonymousRecord[]
