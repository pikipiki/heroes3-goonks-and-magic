export function skillTreeChildren<
  Skill extends {
    id: string | number
    parentId?: string | number | null
  },
>(
  nodes: readonly Skill[],
  parent: string | number | null,
  ids: ReadonlySet<string | number>,
  ancestors: ReadonlySet<string | number>,
): Skill[] {
  const candidateNodes = nodes.filter((node) => {
    if (parent === null) {
      return !node.parentId || !ids.has(node.parentId)
    }

    return node.parentId === parent
  })

  return candidateNodes.filter((node) => !ancestors.has(node.id))
}
