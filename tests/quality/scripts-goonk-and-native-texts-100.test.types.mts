export interface PreviewFiles {
  readonly default: {
    readFileSync(file: unknown): string
    writeFileSync(target: unknown, body: string): number
  }
}
