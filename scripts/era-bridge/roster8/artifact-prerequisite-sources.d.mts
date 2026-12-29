interface ArtifactPrerequisiteOptions {
  sourceId?: number
  contract?: unknown
}

interface ArtifactPrerequisiteReview {
  sourceId: number
  fields: Record<string, number>
  complete: false
  nativeValidated: false
  activationAllowed: false
  pendingMechanics: string[]
}

export const ARTIFACT_PREREQUISITE_IDS: readonly number[]
export const ARTIFACT_PREREQUISITES_REVIEW_CONTRACT: 'source-artifact-prerequisites-review-v1'

export function reviewArtifactPrerequisite(
  text: string,
  options?: ArtifactPrerequisiteOptions,
): ArtifactPrerequisiteReview
