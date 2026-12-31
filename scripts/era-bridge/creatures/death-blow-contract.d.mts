export const SOURCE_DEATH_BLOW_CONTRACT: 'source-deathblow-crt-v1'

interface DeathBlowActor {
  sourceId: number
  kind: 'cfg' | 'xp'
  nativeExperienceProfile: true
}

interface DeathBlowRequest extends DeathBlowActor {
  contract: typeof SOURCE_DEATH_BLOW_CONTRACT
  nativeId: string
}

interface DeathBlowBinding extends DeathBlowRequest {
  operation: 'deathBlowCRT'
  parameters: Record<string, never>
  implementation: string
  evidence: string[]
  activationReady: false
}

export function requireSourceDeathBlowBinding(
  binding: unknown,
  actor: DeathBlowActor,
): DeathBlowBinding
export function createSourceDeathBlowBinding(
  request: DeathBlowRequest,
): DeathBlowBinding
