export function addReleaseStyles(
  moduleAddress: string,
  names: readonly string[],
): void {
  const { search } = new URL(moduleAddress)
  for (const name of names) {
    const address = new URL(`./${name}.css`, moduleAddress)
    address.search = search
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = address.href
    document.head.append(link)
  }
}
