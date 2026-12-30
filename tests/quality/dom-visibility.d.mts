interface HiddenDeclaration {
  key: string
  scope: string
  property: string
  line: number
}

export function isHiddenDeclaration(
  property: string | null | undefined,
  value: unknown,
): boolean

export function isHiddenStyleText(value: unknown): boolean

export function additionalHiddenDeclarations(
  before: string,
  after: string,
  filename: string,
): HiddenDeclaration[]
