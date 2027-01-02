import type { Node, Literal } from 'estree'

export type DiagnosticCounts = Record<string, number>
export type CountDiagnostics = (source: string, filePath: string) => number

export interface BaselineSettings {
  baseline: string
  label?: string
  current: Readonly<DiagnosticCounts>
  inheritedRules?: (source: string, filePath: string) => readonly string[]
}

export type SignalNode = Node & { source: Literal }
export type Renames = ReadonlyMap<string, string>
export type InheritedRules = BaselineSettings['inheritedRules']
