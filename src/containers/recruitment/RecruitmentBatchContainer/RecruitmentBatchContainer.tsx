import { BatchActions } from '../../../components/recruitment/BatchActions/BatchActions'
import { RecruitedCreature } from '../../../components/recruitment/RecruitedCreature/RecruitedCreature'
import { RecruitPortrait } from '../../../components/recruitment/RecruitPortrait/RecruitPortrait'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Portal,
  Typography,
} from '../../../components/material/components.mjs'
import { recruitmentBatchView } from '../../../utils/recruitmentBatchView'
import type { ReactNode } from 'react'
import type { RecruitmentBatchContainerProps } from './RecruitmentBatchContainer.types'

export function RecruitmentBatchContainer({
  state,
  sheet,
  pictureOf,
  confirm,
  close,
}: RecruitmentBatchContainerProps): ReactNode {
  const translate = useTranslation()
  const { rows, note, isResult, primary, cancelLabel } = recruitmentBatchView(
    useSource(state),
    translate,
  )

  return (
    <>
      <Box component="section" className="recruit-batch-content">
        <Box className="recruit-all-roster">
          {rows.map(({ level, unit, facts }) => (
            <RecruitedCreature
              key={level}
              name={unit.name}
              facts={facts}
              portrait={
                <RecruitPortrait unit={unit} picture={pictureOf(unit)} />
              }
            />
          ))}
        </Box>
        <Typography
          component="p"
          variant="body2"
          className="recruit-batch-note"
          role={isResult ? 'status' : undefined}
        >
          {note}
        </Typography>
      </Box>
      <Portal container={sheet}>
        <BatchActions
          primary={primary}
          cancelLabel={cancelLabel}
          onPrimary={isResult ? close : confirm}
          onCancel={close}
        />
      </Portal>
    </>
  )
}
