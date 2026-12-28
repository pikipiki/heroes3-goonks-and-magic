import type { RadarChartProps } from '@mui/x-charts/RadarChart'

export interface RadarOptions {
  readonly series: RadarChartProps['series']
  readonly metrics: RadarChartProps['radar']['metrics']
  readonly height: number
  readonly label: string
  readonly margin?: RadarChartProps['margin']
}
