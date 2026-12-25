export interface PreviewUnit {
  readonly id?: unknown
  readonly previewKey?: unknown
}

export function fortPreviewSources<Unit extends PreviewUnit>(
  units: readonly Unit[] | null | undefined,
  uploadedRects: { has(key: unknown): boolean } | null | undefined,
): Unit[] {
  const ready = (unit: Unit): number =>
    Number(!!uploadedRects?.has(unit.previewKey ?? unit.id))

  return [...(units || [])].sort(
    (first, second) => ready(first) - ready(second),
  )
}
