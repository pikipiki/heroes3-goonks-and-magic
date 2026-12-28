export function skillTreeChildren(nodes, parent, knownIds, ancestors) {
  const candidateNodes = nodes.filter((node) => {
    if (parent === null) {
      return !node.parentId || !knownIds.has(node.parentId)
    }
    return node.parentId === parent
  })
  return candidateNodes.filter((node) => !ancestors.has(node.id))
}
