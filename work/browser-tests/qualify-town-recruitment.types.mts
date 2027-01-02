export interface RecruitmentBoundary {
  events: readonly {
    kind: 'pointer' | 'command'
    args: readonly [number, ...number[]]
  }[]
}
