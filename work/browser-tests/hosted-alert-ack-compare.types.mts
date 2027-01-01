export interface AlertLabels {
  library: string
  details: string
  toggle: string
  ack: string
}

export interface AlertComparison {
  name: string
  changedPixels: number
  confirmation: string
  expectedSha256: string
  actualSha256: string
}

export interface AlertFailure {
  name: string
  error: string
}
