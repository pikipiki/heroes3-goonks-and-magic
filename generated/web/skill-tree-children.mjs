export function skillTreeChildren(nodes, parent, ids, ancestors) {
  const candidateNodes = nodes.filter((node) => {
    if (parent === null) {
      return !node.parentId || !ids.has(node.parentId)
    }
    return node.parentId === parent
  })
  return candidateNodes.filter((node) => !ancestors.has(node.id))
}
