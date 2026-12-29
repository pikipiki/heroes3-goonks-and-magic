interface CppComment {
  type: 'block' | 'line'
  value: string
  start: number
  end: number
  startLine: number
  endLine: number
}

interface Analysis {
  counts: Record<string, number>
  metrics: {
    comments: number
    commentLines: number
    fullCommentOnlyLines: number
    toolingLines: number
  }
}

export declare const cppCommentScope: RegExp

export function scanCppComments(source: string): CppComment[]

export function analyzeCppComments(source: string): Analysis
