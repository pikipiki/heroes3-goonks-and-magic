export function skillTreeSubtitle(
  reason: string | null | undefined,
  description: string | undefined,
): string | undefined {
  if (reason) {
    return reason
  }

  return description
}
