export function hasReliefGraphics() {
  return 'WebGL2RenderingContext' in globalThis
}
export async function askForTilt() {
  const tilt = Reflect.get(globalThis, 'DeviceOrientationEvent')
  if (typeof tilt !== 'function') {
    return
  }
  const ask = Reflect.get(tilt, 'requestPermission')
  if (typeof ask !== 'function') {
    return
  }
  try {
    await Reflect.apply(ask, tilt, [])
  } catch {
    return
  }
}
