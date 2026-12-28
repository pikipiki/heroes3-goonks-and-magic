import { useState } from 'react'
import { Typography } from '../../../components/material/components.mjs'
import { SetupDisclosure } from '../../setup/SetupDisclosure/SetupDisclosure'
import type { ReactNode } from 'react'
import type { ProgressionRulesProps } from './ProgressionRules.types'

export function ProgressionRules({
  title,
  rules,
}: ProgressionRulesProps): ReactNode {
  const [isOpen, setOpen] = useState(false)

  return (
    <SetupDisclosure
      className="progression-rules"
      title={title}
      open={isOpen}
      onToggle={setOpen}
    >
      <Typography component="p" variant="body2">
        {rules}
      </Typography>
    </SetupDisclosure>
  )
}
