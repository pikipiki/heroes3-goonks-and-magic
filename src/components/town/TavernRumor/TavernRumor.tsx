import { useState } from 'react'
import { Typography } from '../../../ui/components.mjs'
import { SetupDisclosure } from '../../setup/SetupDisclosure/SetupDisclosure'
import type { ReactNode } from 'react'
import type { TavernRumorProps } from './TavernRumor.types'

export function TavernRumor({ title, rumor }: TavernRumorProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <SetupDisclosure
      className=""
      title={title}
      open={isOpen}
      onToggle={setIsOpen}
    >
      <Typography component="p" variant="body2">
        {rumor}
      </Typography>
    </SetupDisclosure>
  )
}
