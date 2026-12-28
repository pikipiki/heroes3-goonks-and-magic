export function buildingPrerequisiteKey(
  identifier: string | number | null | undefined,
  name: string,
): string | number {
  return identifier || name
}
