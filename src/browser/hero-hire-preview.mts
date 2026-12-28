import type {
  HeroHirePreviews,
  HeroHireTab,
} from './hero-hire-preview.types.mts'

export function selectHeroHirePreview<PreviewValue>(
  tabId: HeroHireTab,
  previews: HeroHirePreviews<PreviewValue>,
): PreviewValue | undefined {
  const preview = previews[tabId]
  if (preview) {
    return preview
  }

  return undefined
}
