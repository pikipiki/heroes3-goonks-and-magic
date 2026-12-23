export const oddValues = [
  undefined,
  null,
  '',
  0,
  -0,
  -1,
  1,
  2,
  1.5,
  NaN,
  Infinity,
  -Infinity,
  '72',
  'constructor',
  '__proto__',
  true,
  false,
]

export function createRandom(seed) {
  let state = seed
  const next = (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * limit)
  }
  return { next, pick: (values) => values[next(values.length)] }
}

export function* combinations(fields) {
  const [[name, values], ...others] = Object.entries(fields)
  const tails = others.length
    ? [...combinations(Object.fromEntries(others))]
    : [{}]
  for (const value of values)
    for (const tail of tails) yield { [name]: value, ...tail }
}

export function sample(fields, random) {
  const record = {}
  for (const [name, values] of Object.entries(fields))
    if (random.next(5)) record[name] = random.pick(values)
  return record
}
