import { RailHeader } from '../../../components/layout/RailHeader/RailHeader'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box } from '../../../components/material/components.mjs'
import { recruitmentHallView } from '../../../utils/recruitmentHallView'
import { HallOfferContainer } from '../HallOfferContainer/HallOfferContainer'
import { HallRosterContainer } from '../HallRosterContainer/HallRosterContainer'
import type { ReactNode } from 'react'
import type { RecruitmentHallContainerProps } from './RecruitmentHallContainer.types'

const TITLE_ID = 'recruitment-hall-title'

export function RecruitmentHallContainer({
  state,
  actions,
  pricesOf,
  attachList,
  attachPicture,
}: RecruitmentHallContainerProps): ReactNode {
  const translate = useTranslation()
  const { families, offer, canRecruitAll } = recruitmentHallView(
    useSource(state),
    translate,
  )

  return (
    <>
      <RailHeader
        className="creature-view-head"
        title={translate('recruitment.title')}
        titleId={TITLE_ID}
        closeLabel={translate('common.close')}
        closeFilled
        onClose={actions.close}
      />
      <Box className="hall-layout">
        <HallRosterContainer
          families={families}
          actions={actions}
          attachList={attachList}
          attachPicture={attachPicture}
          pricesOf={pricesOf}
        />
        {offer && (
          <HallOfferContainer
            offer={offer}
            canRecruitAll={canRecruitAll}
            actions={actions}
            pricesOf={pricesOf}
          />
        )}
      </Box>
    </>
  )
}
