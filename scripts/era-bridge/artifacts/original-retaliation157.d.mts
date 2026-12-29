interface RetaliationShield {
  crimsonShieldOfRetribution: {
    bonuses: Record<string, unknown>
    graphics?: unknown
  }
}

interface RetaliationBinding {
  schemaVersion: 1
  artifact: typeof ORIGINAL_RETALIATION_SHIELD
}

export const ORIGINAL_RETALIATION_SHIELD: 'wake-of-gods.artifacts:crimsonShieldOfRetribution'

export function validateOriginalRetaliationShield(
  root: unknown,
): RetaliationBinding
export function originalRetaliationDefinition(
  definitions: RetaliationShield,
): RetaliationShield
