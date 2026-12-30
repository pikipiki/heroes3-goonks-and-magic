export interface CompatibilitySummary {
  sourceScripts: number
  triggerDeclarations: number
  postTriggerDeclarations: number
  initializationSections: number
  eventStatuses: Record<string, number>
  sourceReplacers: number
  acceptedOfflineReplacers: number
  sourceCreatures: number
  creatureConfigs: number
  creaturePropertyRules: number
  resolvedCreatureConfigs: number
  globalConfigs: number
  globalConfigRules: number
  sourcePlugins: number
  experienceRules: number
  xpStatuses: Record<string, number>
  artifacts: number
  activeArtifacts: number
  artifactPropertyRules: number
  banks: number
  registeredBanks: number
  dwellings: number
  registeredDwellings: number
}

interface FileReference {
  file: string
}

interface EventSource extends FileReference {
  line: number
  endLine: number
  trigger: string
  codeSha256: string
}

export interface CompatibilityReport {
  reference: {
    tumMetadata: { mod_version: string }
    wogPortVersion: string
    release: string
  }
  summary: CompatibilitySummary
  nativeMechanisms: Array<
    Record<'id', string> & {
      name: string
      status: string
      scope: string
      evidence: FileReference[]
    }
  >
  banks: Array<{ sourceId: number; name: string; nativeDefinitions: string[] }>
  backlog: Array<{
    priority: number
    title: string
    scope: string
    acceptance: string
  }>
  events: Array<
    Record<'id', string> & {
      source: EventSource
      status: string
      bindings: Array<{
        scope: string
        implementation: FileReference[]
        evidence: FileReference[]
      }>
    }
  >
  scripts: Array<
    FileReference & {
      triggers: number
      postTriggers: number
      statusCounts: Record<string, number>
    }
  >
}
