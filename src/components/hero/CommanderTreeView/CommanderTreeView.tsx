import { useState } from 'react'
import { Box } from '../../../components/material/components.mjs'
import { SetupDisclosure } from '../../setup/SetupDisclosure/SetupDisclosure'
import { CommanderAbilityEffect } from '../CommanderAbilityEffect/CommanderAbilityEffect'
import { CommanderAbilityHeader } from '../CommanderAbilityHeader/CommanderAbilityHeader'
import { CommanderMasteryRow } from '../CommanderMasteryRow/CommanderMasteryRow'
import { CommanderSkillIcon } from '../CommanderSkillIcon/CommanderSkillIcon'
import { CommanderSkillRank } from '../CommanderSkillRank/CommanderSkillRank'
import { CommanderTreeChoice } from '../CommanderTreeChoice/CommanderTreeChoice'
import { CommanderTreeIntroduction } from '../CommanderTreeIntroduction/CommanderTreeIntroduction'
import { CommanderTreeToolbar } from './CommanderTreeToolbar'

import type { ReactNode } from 'react'
import type {
  ChooseCommanderSkill,
  CommanderTreeAbilityView,
  CommanderTreeSkillView,
  CommanderTreeViewProps,
} from './CommanderTreeView.types'

function masteryRow(
  skill: CommanderTreeSkillView,
  onSelect: ChooseCommanderSkill,
): ReactNode {
  const { skillId, name, icon, rank, valueLabel, choice } = skill
  const action = choice ? (
    <CommanderTreeChoice {...choice} onChoose={onSelect} />
  ) : (
    <small>{valueLabel}</small>
  )

  return (
    <CommanderMasteryRow
      key={skillId}
      skillId={skillId}
      name={name}
      icon={<CommanderSkillIcon artworkUrl={icon.artworkUrl} />}
      rank={<CommanderSkillRank {...rank} />}
      action={action}
    />
  )
}

function abilityDetails(
  ability: CommanderTreeAbilityView,
  requirementsLabel: string,
  onSelect: ChooseCommanderSkill,
): ReactNode {
  const { effect, prerequisites, choice } = ability

  return (
    <>
      <CommanderAbilityEffect effect={effect} />
      <Box
        className="tree-prerequisites"
        role="group"
        aria-label={requirementsLabel}
      >
        {prerequisites.map(({ skillId, name, icon, met: isMet, rank }) => (
          <Box key={skillId} className="tree-prerequisite" data-met={isMet}>
            <CommanderSkillIcon artworkUrl={icon.artworkUrl} />
            <span className="tree-rank-copy">
              <span>{name}</span>
              <CommanderSkillRank {...rank} />
            </span>
          </Box>
        ))}
      </Box>
      {choice && <CommanderTreeChoice {...choice} onChoose={onSelect} />}
    </>
  )
}

export function CommanderTreeView({
  toolbarHost,
  toolbar,
  introduction,
  masteryTitle,
  masteryOpen,
  skills,
  requirementsLabel,
  abilities,
  expanded,
  onSelect,
}: CommanderTreeViewProps): ReactNode {
  const [masteryExpanded, setMasteryExpanded] = useState(masteryOpen)
  const [openAbilities, setOpenAbilities] = useState(expanded)

  function setAbility(abilityId: number, open: boolean): void {
    const remaining = open
      ? [abilityId]
      : openAbilities.filter((openId) => openId !== abilityId)
    setOpenAbilities(remaining)
  }

  return (
    <>
      {!toolbarHost && (
        <Box className="tree-toolbar">
          <CommanderTreeToolbar {...toolbar} />
        </Box>
      )}
      <CommanderTreeIntroduction introduction={introduction} />
      <SetupDisclosure
        className="tree-mastery"
        title={masteryTitle}
        open={masteryExpanded}
        onToggle={setMasteryExpanded}
      >
        <Box className="tree-mastery-rows">
          {skills.map((skill) => masteryRow(skill, onSelect))}
        </Box>
      </SetupDisclosure>
      <Box className="tree-abilities">
        {abilities.map((ability) => {
          const { abilityId, state, title, status, prerequisites } = ability
          const icons = prerequisites.map(({ skillId, icon }) => (
            <CommanderSkillIcon key={skillId} artworkUrl={icon.artworkUrl} />
          ))

          return (
            <SetupDisclosure
              key={abilityId}
              className="tree-ability"
              attributes={{
                'data-tree-ability': abilityId,
                'data-status': state,
              }}
              title={
                <CommanderAbilityHeader
                  icon={icons}
                  title={title}
                  status={status}
                />
              }
              open={openAbilities.includes(abilityId)}
              onToggle={(open) => setAbility(abilityId, open)}
            >
              {abilityDetails(ability, requirementsLabel, onSelect)}
            </SetupDisclosure>
          )
        })}
      </Box>
    </>
  )
}
