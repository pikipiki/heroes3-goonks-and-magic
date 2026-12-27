export function materialFixtureNodes(host: Element, fixture: string): Node[] {
  const range = host.ownerDocument.createRange()
  range.selectNodeContents(host)

  return Array.from(range.createContextualFragment(fixture).childNodes)
}

export const MATERIAL_FIXTURE_NODES = materialFixtureNodes.toString()
