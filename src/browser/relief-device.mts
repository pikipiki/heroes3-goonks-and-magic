export function hasReliefGraphics(): boolean {
  return 'WebGL2RenderingContext' in globalThis
}

export async function askForTilt(): Promise<void> {
  const tilt: unknown = Reflect.get(globalThis, 'DeviceOrientationEvent')

  if (typeof tilt !== 'function') {
    return
  }

  const ask: unknown = Reflect.get(tilt, 'requestPermission')

  if (typeof ask !== 'function') {
    return
  }

  try {
    await Reflect.apply(ask, tilt, [])
  } catch {
    return
  }
}
