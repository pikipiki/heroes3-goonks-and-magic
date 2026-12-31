import type { Command, Operand, Program } from './importer.mjs'

interface SourceOptions {
  source?: string
  encoding?: string
}
interface CompilerOptions extends SourceOptions {
  bindings?: Record<string, number> | null | readonly unknown[]
  dialect?: string
}
interface ScriptToken {
  statement: string
  offset: number
  endOffset: number
  line: number
  sha256: string
}
interface CampaignProgram extends Program {
  contract: string
  source: string
  encoding: string
  sourceSha256?: string
  bindings?: Record<string, number>
}

export const campaignReceivers: Set<string>
export function splitOutside(text: string, separator?: string): string[]
export function parseOperand(raw: string): Operand
export function parseConditions(
  raw: string,
  junction?: string,
): Command['conditions']
export function parseServiceOperand(raw: string): Operand
export function parseOperations(
  body: string,
  receiver: string,
): Command['operations']
export function tokenizeErm(
  bytes: Buffer,
  options?: SourceOptions,
): ScriptToken[]
export function compileErm(
  bytes: Buffer | string,
  options?: CompilerOptions,
): CampaignProgram
