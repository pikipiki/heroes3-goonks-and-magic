import type { getPropertyName } from '@eslint-community/eslint-utils'
import type { Node } from 'estree'

export type StyleName = ReturnType<typeof getPropertyName>
export type Report = (node: Node) => void
