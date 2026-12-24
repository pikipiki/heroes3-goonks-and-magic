import { StubImage, oddValues } from '../inputs.mjs'

const identifiers = Array.from({ length: 160 }, (_, spell) => spell - 5)

class PlainImage extends StubImage {
  decode = undefined
}

const warm = (Picture) => (module) => {
  const previous = globalThis.Image
  StubImage.requested = []
  StubImage.decoded = 0
  if (Picture) globalThis.Image = Picture
  else delete globalThis.Image
  try {
    const results = [module.warmSpellIcons(), StubImage.requested.length]
    results.push(module.warmSpellIcons(), StubImage.requested.length)
    return [results, StubImage.decoded, StubImage.requested]
  } finally {
    if (previous) globalThis.Image = previous
    else delete globalThis.Image
  }
}

export default function* spellIconCases() {
  for (const spell of [
    ...identifiers,
    ...identifiers.map(String),
    ...oddValues,
  ])
    yield [`icon ${String(spell)}`, (module) => module.spellIconURL(spell)]
  yield ['no image support', warm(null)]
  yield ['no decoding support', warm(PlainImage)]
}
