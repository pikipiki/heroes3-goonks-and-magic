import { skillTreeSubtitle } from '../../../browser/skill-tree-subtitle.mts'
import { skillTreeChildren } from '../../../browser/skill-tree-children.mts'
import {
  Box,
  Typography,
  Chip,
  List,
  ListItem,
} from '../../../components/material/components.mjs'
import { ChoiceTile } from '../heroes-kit.mts'
import { useGameMessage, Picture, Empty } from '../shared.js'
import type { ReactElement } from 'react'
import type { SkillTreeProps } from './SkillTree.types'

export function SkillTree({
  nodes,
  selected,
  onSelect,
  label,
}: SkillTreeProps): ReactElement {
  const translate = useGameMessage(),
    nodeIds = new Set(nodes.map((node) => node.id))

  function branch(
    parent: string | null,
    ancestors: Set<string>,
  ): ReactElement[] {
    return skillTreeChildren(nodes, parent, nodeIds, ancestors).map((node) => {
      const visitedNodes = [...ancestors, node.id]
      const currentBranch = new Set(visitedNodes)

      return (
        <ListItem key={node.id} disableGutters sx={{ display: 'block' }}>
          <ChoiceTile
            name={node.name}
            subtitle={skillTreeSubtitle(node.reason, node.description)}
            selected={node.id === selected}
            disabled={!onSelect || node.disabled}
            onClick={() => onSelect?.(node.id)}
          >
            <Picture src={node.image} />
            <Chip label={node.level} size="small" />
          </ChoiceTile>
          {node.prerequisites && node.prerequisites.length > 0 && (
            <Typography variant="caption">
              {translate('gameComponents.prerequisites')} :{' '}
              {node.prerequisites.join(', ')}
            </Typography>
          )}
          <List disablePadding sx={{ pl: 2, borderLeft: '1px solid #a5884b' }}>
            {branch(node.id, currentBranch)}
          </List>
        </ListItem>
      )
    })
  }

  const roots = branch(null, new Set())

  return (
    <Box
      role="group"
      aria-label={label || translate('heroSheet.skills')}
      data-game-component="skills"
    >
      {roots.length ? <List disablePadding>{roots}</List> : <Empty />}
    </Box>
  )
}
