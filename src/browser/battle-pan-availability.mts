export function battlePanAvailable(
  engineCameraActive: boolean,
  dualViewActive: boolean,
  closeView: boolean,
): boolean {
  return !engineCameraActive && (dualViewActive || closeView)
}
