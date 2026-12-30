export function hasReliefGraphics() {
  return 'WebGL2RenderingContext' in globalThis
}
export async function askForTilt() {
  const tilt = Reflect.get(globalThis, 'DeviceOrientationEvent')
  if (typeof tilt !== 'function') {
    return
  }
  const request = Reflect.get(tilt, 'requestPermission')
  if (typeof request !== 'function') {
    return
  }
  try {
    await Reflect.apply(request, tilt, [])
  } catch {
    return
  }
}
