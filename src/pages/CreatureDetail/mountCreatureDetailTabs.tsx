import { useState } from 'react'
import { CreatureExperience } from '../../components/creature/CreatureExperience/CreatureExperience'
import { CreatureInspectionDescription } from '../../components/creature/CreatureInspectionDescription/CreatureInspectionDescription'
import { RecruitNarrative } from '../../components/creature/RecruitNarrative/RecruitNarrative'
import { CreatureSheetHeading } from '../../components/creature/CreatureSheetHeading/CreatureSheetHeading'
import { CreatureDetailTabs } from '../../components/creature/CreatureDetailTabs/CreatureDetailTabs'
import { Box } from '../../components/material/components.mjs'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { CreatureExperienceProps } from '../../components/creature/CreatureExperience/CreatureExperience.types'
import type { CreatureInspectionDescriptionProps } from '../../components/creature/CreatureInspectionDescription/CreatureInspectionDescription.types'
import type { ReactElement } from 'react'
import type { RecruitNarrativeProps } from '../../components/creature/RecruitNarrative/RecruitNarrative.types'
import type { CreatureSheetHeadingProps } from '../../components/creature/CreatureSheetHeading/CreatureSheetHeading.types'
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

export function showCreatureSheetHeading(
  host: Element,
  props: CreatureSheetHeadingProps,
): void {
  renderScreen(host, <CreatureSheetHeading {...props} />)
}

export function showRecruitNarrative(
  host: Element,
  props: RecruitNarrativeProps,
): void {
  renderScreen(host, <RecruitNarrative {...props} />)
}

export function showCreatureExperience(
  host: Element,
  props: CreatureExperienceProps,
): void {
  renderScreen(host, <CreatureExperience {...props} />)
}

export function showCreatureInspectionDescription(
  host: Element,
  props: CreatureInspectionDescriptionProps,
): void {
  renderScreen(host, <CreatureInspectionDescription {...props} />)
}
