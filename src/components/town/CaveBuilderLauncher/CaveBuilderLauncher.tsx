import { useTranslation } from '../../../hooks/useTranslation'
import { Button } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CaveBuilderLauncherProps } from './CaveBuilderLauncher.types'

export function CaveBuilderLauncher({
  onOpen,
}: CaveBuilderLauncherProps): ReactNode {
  const translate = useTranslation()

  return (
    <Button
      type="button"
      variant="outlined"
      data-builder-open
      data-mui-component="Button"
      onClick={onOpen}
    >
      {translate('caveBuilder.open')}
    </Button>
  )
}
