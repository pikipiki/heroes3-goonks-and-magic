export type ReadRange = (
  url: string,
  size: number,
  start: number,
  end: number,
) => Uint8Array

export type FetchRange = (
  ...range: Parameters<ReadRange>
) => Promise<Uint8Array>

const missingFile = (path: string) =>
  Error(`Fichier du jeu indisponible ou incomplet : ${path}`)

export const readBinary: ReadRange = (url, size, start, end) => {
  const ranged = start !== 0 || end !== size

  const request = (position: number, partial = ranged) => {
    const xhr = new XMLHttpRequest()
    xhr.open('GET', url, false)
    xhr.overrideMimeType('text/plain; charset=x-user-defined')
    if (partial) xhr.setRequestHeader('Range', `bytes=${position}-${end - 1}`)

    xhr.send()

    return xhr
  }

  const isPartial = (xhr: XMLHttpRequest, position: number) =>
    xhr.status === 206 &&
    xhr.getResponseHeader('Content-Range') ===
      `bytes ${position}-${end - 1}/${size}`

  const lostPrefix = (xhr: XMLHttpRequest, position: number) =>
    isPartial(xhr, position) && xhr.responseText.length !== end - position

  let from = start
  let xhr = request(from)
  if (start && lostPrefix(xhr, from)) {
    from -= 1
    xhr = request(from)
    if (lostPrefix(xhr, from)) xhr = request(0, false)
  }

  const whole = xhr.status === 200
  const text = xhr.responseText
  if (
    (!whole && !isPartial(xhr, from)) ||
    text.length !== (whole ? size : end - from)
  )
    throw missingFile(new URL(url).pathname)

  const skip = whole ? 0 : start - from
  const bytes = new Uint8Array(text.length - skip)
  for (let index = 0; index < bytes.length; index++)
    bytes[index] = text.charCodeAt(skip + index) & 255

  return bytes
}

export const fetchBinary: FetchRange = async (url, size, start, end) => {
  const ranged = start !== 0 || end !== size
  const response = await fetch(
    url,
    ranged ? { headers: { Range: `bytes=${start}-${end - 1}` } } : {},
  )
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (response.status === 200 && bytes.length === size) return bytes

  if (
    response.status === 206 &&
    bytes.length === end - start &&
    response.headers.get('Content-Range') ===
      `bytes ${start}-${end - 1}/${size}`
  )
    return bytes

  throw missingFile(new URL(url, location.href).pathname)
}
