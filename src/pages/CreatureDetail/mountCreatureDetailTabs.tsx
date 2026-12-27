import { useState } from 'react'
import { CreatureDetailTabs } from '../../components/creature/CreatureDetailTabs/CreatureDetailTabs'
import { Box } from '../../ui/components.mjs'
import { renderScreen } from '../../ui/runtime.mjs'

import type { ReactElement } from 'react'
import type {
  CreatureDetailTab,
  CreatureDetailTabsProps,
} from '../../components/creature/CreatureDetailTabs/CreatureDetailTabs.types'

function CreatureDetailNavigation(
  props: CreatureDetailTabsProps,
): ReactElement {
  const [selected, setSelected] = useState(props.selected)

  function handleSelection(nextTab: CreatureDetailTab): void {
    setSelected(nextTab)
    props.onSelect(nextTab)
  }

  return (
    <>
      <CreatureDetailTabs
        {...props}
        selected={selected}
        onSelect={handleSelection}
      />
      <Box
        id="creature-tab-panel"
        className="creature-inspection__panel"
        role="tabpanel"
        tabIndex={0}
      />
    </>
  )
}

export function showCreatureDetailTabs(
  host: Element,
  props: CreatureDetailTabsProps,
): void {
  renderScreen(host, <CreatureDetailNavigation {...props} />)
}
