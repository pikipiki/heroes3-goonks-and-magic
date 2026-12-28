export function battlePanAvailable(
  engineCameraActive,
  dualViewActive,
  closeView,
) {
  return !engineCameraActive && (dualViewActive || closeView)
}
