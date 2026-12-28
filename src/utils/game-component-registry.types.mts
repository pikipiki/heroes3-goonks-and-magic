export type GameComponentEntry = readonly [exportName: string, filePath: string]
export type GameComponentRegistry = Readonly<Record<string, GameComponentEntry>>
