import type { ReactElement } from 'react'
import type { CreatureSheetHeadingProps } from './CreatureSheetHeading.types'

export function CreatureSheetHeading({
  name,
  stackCount,
}: CreatureSheetHeadingProps): ReactElement {
  return (
    <>
      {name}
      {stackCount === undefined ? null : (
        <>
          {' '}
          <span className="creature-stack-count">× {stackCount}</span>
        </>
      )}
    </>
  )
}
