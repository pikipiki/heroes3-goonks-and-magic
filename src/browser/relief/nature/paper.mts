export const MATERIAL_SIZE = 256

const LARGEST = 255

export function grey(level: number, opacity = 1): string {
  const part = Math.round(Math.min(LARGEST, Math.max(0, level)))

  return `rgba(${part}, ${part}, ${part}, ${opacity})`
}

export function fill(paper: CanvasRenderingContext2D, level: number): void {
  paper.fillStyle = grey(level)
  paper.fillRect(0, 0, MATERIAL_SIZE, MATERIAL_SIZE)
}
