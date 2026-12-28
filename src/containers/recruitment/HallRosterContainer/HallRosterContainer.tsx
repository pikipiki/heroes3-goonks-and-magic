import { CreaturePrice } from '../../../components/recruitment/CreaturePrice/CreaturePrice'
import { HallFamily } from '../../../components/recruitment/HallFamily/HallFamily'
import { HallForm } from '../../../components/recruitment/HallForm/HallForm'
import { useTranslation } from '../../../hooks/useTranslation'
import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { HallRosterContainerProps } from './HallRosterContainer.types'

const ONE_CREATURE = 1

export function HallRosterContainer({
  families,
  actions,
  attachList,
  attachPicture,
  pricesOf,
}: HallRosterContainerProps): ReactNode {
  const translate = useTranslation()

  return (
    <Box
      className="hall-families"
      aria-label={translate('recruitment.forms')}
      ref={attachList}
    >
      {families.map(({ level, title, stock, forms }) => (
        <HallFamily key={level} title={title} stock={stock}>
          {forms.map((form) => (
            <HallForm
              key={form.unitId}
              form={form}
              price={
                <CreaturePrice prices={pricesOf(form.cost, ONE_CREATURE)} />
              }
              lockLabel={translate('recruitment.lock')}
              attachPicture={attachPicture}
              onPress={actions.press}
              onFocus={actions.select}
            />
          ))}
        </HallFamily>
      ))}
    </Box>
  )
}
