import { readMessage } from '../i18n/messages'
import React from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { ThemeProvider } from '@mui/material/styles'
import { RadarChart } from '@mui/x-charts/RadarChart'
import { heroesTheme } from '../styles/theme.mts'

import type { Root } from 'react-dom/client'
import type { RadarChartProps } from '@mui/x-charts/RadarChart'
import type { RadarOptions } from './radar-runtime.types.mjs'

const ROOTS = new WeakMap<HTMLElement, Root>()
const MINIMUM_HEIGHT = 140
const RADAR_DIVISIONS = 3
const RADAR_SHAPE = 'sharp'
const DEFAULT_MARGIN = { top: 20, bottom: 20, left: 84, right: 84 }
const PRECISE_POINTER_QUERY = '(any-pointer: fine)'
const METRIC_LABELS: Readonly<Record<string, string>> = {
  [readMessage('radar.longWoodOre', 'en')]: readMessage('radar.woodOre', 'en'),
  [readMessage('radar.longRare', 'en')]: readMessage('radar.rare', 'en'),
  [readMessage('radar.longArmy', 'en')]: readMessage('radar.army', 'en'),
  [readMessage('radar.longIncome', 'en')]: readMessage('radar.income', 'en'),
  [readMessage('radar.longWoodOre', 'fr')]: readMessage('radar.woodOre', 'fr'),
  [readMessage('radar.longRare', 'fr')]: readMessage('radar.rare', 'fr'),
  [readMessage('radar.longArmy', 'fr')]: readMessage('radar.army', 'fr'),
  [readMessage('radar.longIncome', 'fr')]: readMessage('radar.income', 'fr'),
}
const GRID_RADIAL_STROKE = '#8d744c'
const GRID_STRIPE_FILL = 'transparent'

function isPrecisePointer(): boolean {
  return (
    typeof matchMedia === 'function' &&
    matchMedia(PRECISE_POINTER_QUERY).matches
  )
}

function formatMetricLabel(name: string): string {
  return METRIC_LABELS[name] || name
}

function buildChartProps({
  series,
  metrics,
  height,
  label,
  margin = DEFAULT_MARGIN,
}: RadarOptions): RadarChartProps {
  const chartHeight = Math.max(MINIMUM_HEIGHT, height)
  const pointerStyle: Pick<RadarChartProps, 'highlight' | 'slotProps'> =
    isPrecisePointer()
      ? {}
      : { highlight: 'none', slotProps: { tooltip: { trigger: 'none' } } }
  const chartStyle = {
    color: heroesTheme.palette.text.primary,
    '& text': {
      fill: heroesTheme.palette.text.primary,
      fontFamily: heroesTheme.typography.fontFamily,
      fontSize: heroesTheme.typography.caption.fontSize,
    },
    '& .MuiRadarGrid-radial': { stroke: GRID_RADIAL_STROKE },
    '& .MuiRadarGrid-stripe': { fill: GRID_STRIPE_FILL },
  }

  return {
    series,
    radar: { metrics, labelFormatter: formatMetricLabel },
    height: chartHeight,
    hideLegend: true,
    ...pointerStyle,
    skipAnimation: true,
    divisions: RADAR_DIVISIONS,
    shape: RADAR_SHAPE,
    'aria-label': label,
    margin,
    sx: chartStyle,
  }
}

export function renderRadar(host: HTMLElement, options: RadarOptions): void {
  let chartRoot = ROOTS.get(host)
  if (!chartRoot) {
    chartRoot = createRoot(host)
    ROOTS.set(host, chartRoot)
  }

  const chartProps = buildChartProps(options)
  const renderer = chartRoot
  flushSync(() =>
    renderer.render(
      React.createElement(
        ThemeProvider,
        { theme: heroesTheme },
        React.createElement(RadarChart, chartProps),
      ),
    ),
  )
}

export function disposeRadar(host: HTMLElement): void {
  const root = ROOTS.get(host)
  if (root) {
    root.unmount()
    ROOTS.delete(host)
  }
}
