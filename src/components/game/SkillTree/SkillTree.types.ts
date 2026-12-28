import type { ReactNode } from 'react'

export interface SkillTreeProps {
  nodes: readonly {
    id: string
    parentId?: string | null
    name: string
    level?: ReactNode
    prerequisites?: readonly string[]
    reason?: string | null
    description?: string
    image?: string | null
    disabled?: boolean
  }[]
  selected?: string | null
  onSelect?: (id: string) => void
  label?: string | null
}
