export function createPictures() {
  const images = new Map()
  const decoded = new WeakSet()
  const failed = new WeakSet()
  const isReady = (picture) =>
    picture.complete && picture.naturalWidth > 0 && decoded.has(picture)
  function load(url) {
    const known = images.get(url)
    if (known) return known
    const picture = new Image()
    picture.addEventListener('error', () => failed.add(picture), {
      once: true,
    })
    picture.addEventListener(
      'load',
      () => {
        if (picture.decode)
          void picture.decode().then(
            () => decoded.add(picture),
            () => failed.add(picture),
          )
        else decoded.add(picture)
      },
      { once: true },
    )
    picture.src = url
    images.set(url, picture)
    return picture
  }
  return {
    load,
    find: (url) => (url ? load(url) : null),
    ready: (picture) => (picture && isReady(picture) ? picture : null),
    settled: (picture) => !picture || isReady(picture) || failed.has(picture),
  }
}
export function drawTownBuilding(ctx, picture, building) {
  const { x: left, y: top, w: width, h: height, crop } = building
  if (!crop) {
    ctx.drawImage(picture, left, top, width, height)
    return
  }
  const [cropLeft, cropTop, cropWidth, cropHeight] = crop
  ctx.drawImage(
    picture,
    cropLeft * picture.naturalWidth,
    cropTop * picture.naturalHeight,
    cropWidth * picture.naturalWidth,
    cropHeight * picture.naturalHeight,
    left,
    top,
    width,
    height,
  )
}
export function drawBackground(ctx, picture, width, height) {
  const { naturalWidth, naturalHeight } = picture
  const scale = Math.max(width / naturalWidth, height / naturalHeight)
  const shownWidth = width / scale
  const shownHeight = height / scale
  ctx.drawImage(
    picture,
    (naturalWidth - shownWidth) / 2,
    (naturalHeight - shownHeight) / 2,
    shownWidth,
    shownHeight,
    0,
    0,
    width,
    height,
  )
}
