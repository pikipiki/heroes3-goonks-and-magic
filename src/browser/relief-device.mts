export function hasReliefGraphics(): boolean {
  return 'WebGL2RenderingContext' in globalThis
}

export async function askForTilt(): Promise<void> {
  const tilt: unknown = Reflect.get(globalThis, 'DeviceOrientationEvent')

  if (typeof tilt !== 'function') {
    return
  }

  const request: unknown = Reflect.get(tilt, 'requestPermission')

  if (typeof request !== 'function') {
    return
  }

  try {
    await Reflect.apply(request, tilt, [])
  } catch {
    return
  }
}
