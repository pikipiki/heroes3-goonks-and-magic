export const artifactPictures = () => ({
  atlas: globalThis.window?.goonkArtifactAtlas,
  cells: globalThis.window?.goonkArtifactIds,
})
export const creaturePreviews = () => ({
  atlas: globalThis.window?.goonkCreaturePreviewAtlas,
  rects: globalThis.window?.goonkCreaturePreviewRects,
  version: globalThis.window?.goonkCreaturePreviewVersion,
})
export const creatureIcons = () => ({
  atlas: globalThis.window?.goonkPortraitAtlas,
  cells: globalThis.window?.goonkPortraitIds,
  version: globalThis.window?.goonkPortraitVersion,
})
export function renewCreatureIcons() {
  window.goonkPortraitVersion = (window.goonkPortraitVersion || 0) + 1
}
export const heroIconAtlas = () => globalThis.window?.goonkHeroIconAtlas
export const visitedObjectPicture = () =>
  globalThis.window?.goonkVisitedObjectAtlas
export const minimapPicture = (level) =>
  globalThis.window?.goonkMinimapLevel === level
    ? globalThis.window?.goonkMinimapAtlas
    : undefined
export const siegePictures = () => ({
  atlas: globalThis.window?.goonkSiegeAtlas,
  pieces: globalThis.window?.goonkSiegePieces || [],
})
export const battlePictures = () => ({
  planes: globalThis.window?.goonkBattlePlanes,
  atlas: globalThis.window?.goonkBattleAtlas,
  cells: globalThis.window?.goonkBattleAtlasIds,
})
export function battlePixels(picture) {
  return picture.goonkPixels
}
export const battleSpriteBounds = () => globalThis.goonkBattleSpriteBounds
export const hasEverySpriteBounds = () =>
  globalThis.goonkBattleSpriteBoundsComplete !== false
export function forgetBattlePictures() {
  window.goonkBattleSpriteBounds = []
  window.goonkBattlePlanes = null
}
export const shownWindowToken = () => globalThis.window?.goonkNativeWindowToken
