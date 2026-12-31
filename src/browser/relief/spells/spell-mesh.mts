const COLUMNS = 24
const LINES = 8

function lineCorners(line: number): readonly number[] {
  const upper = line / LINES
  const lower = (line + 1) / LINES
  const columns = Array.from({ length: COLUMNS + 1 }, (_none, index) => index)
  const strip = columns.flatMap((column) => {
    const across = column / COLUMNS

    return [across, upper, across, lower]
  })

  return [0, upper, ...strip, 1, lower]
}

export function spellMesh(): Float32Array {
  const lines = Array.from({ length: LINES }, (_none, index) => index)

  return new Float32Array(lines.flatMap(lineCorners))
}
