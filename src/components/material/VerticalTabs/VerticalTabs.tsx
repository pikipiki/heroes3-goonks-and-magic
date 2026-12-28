import Tabs from '@mui/material/Tabs'
import MuiTab from '@mui/material/Tab'
import MuiBox from '@mui/material/Box'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { ReactElement } from 'react'
import type {
  VerticalTabsProps,
  VerticalTabsValue,
} from './VerticalTabs.types.mjs'
const LANDSCAPE_QUERY = '(orientation: landscape)'

export function VerticalTabs<
  TValue extends VerticalTabsValue = VerticalTabsValue,
>({
  value,
  onChange,
  items = [],
  label,
  className = '',
  orientation = 'vertical',
  indicatorSide = 'left',
  ...props
}: VerticalTabsProps<TValue>): ReactElement {
  const landscape = useMediaQuery(LANDSCAPE_QUERY)
  const responsiveOrientation = landscape ? 'vertical' : 'horizontal'
  const resolved =
    orientation === 'responsive' ? responsiveOrientation : orientation
  const classes = ['ui-vertical-tabs', className]
    .filter((classToken) => classToken.length > 0)
    .join(' ')

  return (
    <Tabs
      {...props}
      key={resolved}
      component="nav"
      orientation={resolved}
      variant={resolved === 'vertical' ? 'standard' : 'fullWidth'}
      value={value}
      onChange={onChange}
      className={classes}
      aria-label={label}
      data-indicator-side={indicatorSide}
    >
      {items.map((tabEntry, index) => (
        <MuiTab
          key={tabEntry.key ?? tabEntry.value ?? index}
          value={tabEntry.value ?? index}
          id={tabEntry.id}
          disabled={tabEntry.disabled}
          aria-controls={tabEntry.controls}
          onClick={tabEntry.onClick}
          data-mui-component="Tab"
          label={
            <MuiBox component="span" className="ui-tab-label">
              {tabEntry.label}
            </MuiBox>
          }
        />
      ))}
    </Tabs>
  )
}
