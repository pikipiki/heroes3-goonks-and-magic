import {
  Box,
  Button,
  Paper,
  Typography,
  useMediaQuery,
} from '../../components/material/components.mjs'
import { BuildingCompletedNotice } from '../../components/town/BuildingCompletedNotice/BuildingCompletedNotice'
import { TownBuildingDetail } from '../../components/town/TownBuildingDetail/TownBuildingDetail'
import { TownBuildingList } from '../../components/town/TownBuildingList/TownBuildingList'
import TownBuildingPrice from '../../components/town/TownBuildingPrice/TownBuildingPrice'
import { TownBuildingProject } from '../../components/town/TownBuildingProject/TownBuildingProject'
import { TownBuildingTabs } from '../../components/town/TownBuildingTabs/TownBuildingTabs'
import {
  renderNativeSnapshot,
  renderScreen,
} from '../../providers/material/runtime.mjs'

import type { ReactElement } from 'react'
import type {
  TownBuildingCategory,
  TownBuildingListFrameProps,
  TownBuildingSideInfo,
} from './TownBuildingPresentation.types'
import type { TownBuildingDetailProps } from '../../components/town/TownBuildingDetail/TownBuildingDetail.types'
import type { TownBuildingListProps } from '../../components/town/TownBuildingList/TownBuildingList.types'
import type { TownBuildingProjectProps } from '../../components/town/TownBuildingProject/TownBuildingProject.types'

const LANDSCAPE = '(orientation: landscape)'

function categoryOption({ value, label }: TownBuildingCategory): ReactElement {
  return (
    <option key={value} value={value}>
      {label}
    </option>
  )
}

function BuildingListFrame({
  statusLabel,
  selected,
  tabs,
  categoryLabel,
  category,
  categories,
  grailLabel,
}: TownBuildingListFrameProps): ReactElement {
  const landscape = useMediaQuery(LANDSCAPE)

  return (
    <>
      <Box className="building-controls">
        <TownBuildingTabs
          label={statusLabel}
          selected={selected}
          items={tabs}
          landscape={landscape}
        />
        <Box component="label" className="building-category-filter">
          <select
            data-building-category
            aria-label={categoryLabel}
            defaultValue={category}
          >
            {categories.map(categoryOption)}
          </select>
        </Box>
        {grailLabel !== null && (
          <Button
            type="button"
            variant="outlined"
            data-building-grail
            data-mui-component="Button"
          >
            {grailLabel}
          </Button>
        )}
      </Box>
      <Box
        className="building-list"
        id="construction-building-list"
        role="tabpanel"
        aria-labelledby={`building-tab-${selected}`}
        tabIndex={0}
      />
    </>
  )
}

export function showTownBuildingListFrame(
  host: Element,
  props: TownBuildingListFrameProps,
): void {
  renderNativeSnapshot(host, <BuildingListFrame {...props} />)
}

export function showTownBuildingList(
  host: Element,
  props: TownBuildingListProps,
): void {
  renderScreen(host, <TownBuildingList {...props} />)
}

function buildingSide({
  availability,
  dockCost,
  price,
  completion,
}: TownBuildingSideInfo): ReactElement {
  return (
    <Paper
      component="article"
      variant="outlined"
      className="building-side-info"
      data-dock-cost={String(dockCost)}
    >
      <Typography
        component="p"
        variant="body2"
        className="building-availability"
      >
        {availability}
      </Typography>
      {price !== null && <TownBuildingPrice {...price} />}
      {completion !== null && (
        <div>
          <BuildingCompletedNotice {...completion} />
        </div>
      )}
    </Paper>
  )
}

export function showTownBuildingContent(
  host: Element,
  project: TownBuildingProjectProps | null,
  side: TownBuildingSideInfo,
): void {
  renderScreen(
    host,
    <>
      <Box className="building-content">
        {project !== null && <TownBuildingProject {...project} />}
        <Paper
          component="article"
          variant="outlined"
          className="building-detail"
        />
      </Box>
      {buildingSide(side)}
    </>,
  )
}

export function showTownBuildingDetail(
  host: Element,
  props: TownBuildingDetailProps,
): void {
  renderScreen(host, <TownBuildingDetail {...props} />)
}
