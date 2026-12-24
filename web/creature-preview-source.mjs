export function fortPreviewSources(units, uploadedRects) {
  const ready = (unit) =>
    Number(!!uploadedRects?.has(unit.previewKey ?? unit.id))
  return [...(units || [])].sort(
    (first, second) => ready(first) - ready(second),
  )
}
