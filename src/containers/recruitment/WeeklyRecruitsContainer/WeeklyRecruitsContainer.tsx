import { RecruitTable } from '../../../components/recruitment/RecruitTable/RecruitTable'
import { TownChoice } from '../../../components/recruitment/TownChoice/TownChoice'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box, Typography } from '../../../ui/components.mjs'
import { weeklyRecruitsView } from '../../../utils/weeklyRecruitsView'
import type { ReactNode } from 'react'
import type {
  TownRosterProps,
  WeeklyRecruitsContainerProps,
  WeekNoteProps,
} from './WeeklyRecruitsContainer.types'

function WeekNote({ week }: WeekNoteProps): ReactNode {
  return (
    week && (
      <Typography component="p" variant="body2" className="weekly-note">
        {week}
      </Typography>
    )
  )
}

function TownRoster({
  view: { town, towns, daysLeft, week, lines },
  onChooseTown,
}: TownRosterProps): ReactNode {
  const translate = useTranslation()

  return (
    <Box
      component="section"
      className="weekly-roster ui-context-layout"
      data-ui-close-only=""
    >
      <Box
        component="aside"
        data-ui-rail-context=""
        data-ui-header-calendar=""
        data-days={daysLeft}
        data-compact-title=""
      >
        <TownChoice
          town={town}
          towns={towns}
          label={translate('weeklyRecruits.town')}
          onChoose={onChooseTown}
        />
      </Box>
      <Box data-ui-main-panel="">
        <WeekNote week={week} />
        <RecruitTable
          key={town.id}
          lines={lines}
          labels={{
            table: translate('weeklyRecruits.byLevel'),
            creatures: translate('weeklyRecruits.creatures'),
            stock: translate('weeklyRecruits.stock'),
            nextWeek: translate('weeklyRecruits.nextWeek'),
            locked: translate('weeklyRecruits.locked'),
            portal: translate('weeklyRecruits.portal'),
          }}
        />
      </Box>
      <Box data-ui-rail-notes="">
        <Typography component="p" variant="body2" className="weekly-note">
          {translate('weeklyRecruits.lockedNote')}
        </Typography>
        <Typography component="p" variant="body2" className="weekly-note">
          {translate('weeklyRecruits.estimate')}
        </Typography>
      </Box>
    </Box>
  )
}

export function WeeklyRecruitsContainer({
  state,
  chooseTown,
}: WeeklyRecruitsContainerProps): ReactNode {
  const translate = useTranslation()
  const view = weeklyRecruitsView(useSource(state))

  if (view.kind === 'loading') {
    return (
      <Typography component="p" variant="body2" role="status">
        {translate('weeklyRecruits.loading')}
      </Typography>
    )
  }

  if (view.kind === 'empty') {
    return (
      <>
        <WeekNote week={view.week} />
        <Typography component="p" variant="body2">
          {translate('weeklyRecruits.noTown')}
        </Typography>
      </>
    )
  }

  return <TownRoster view={view} onChooseTown={chooseTown} />
}
