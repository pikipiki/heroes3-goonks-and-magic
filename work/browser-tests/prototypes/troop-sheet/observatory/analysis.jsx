import React from 'react'
import {
  Card,
  CardContent,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { RadarChart } from '@mui/x-charts/RadarChart'
import { copy, language, text } from '../troop-sheet-copy.mjs'
import {
  currentRank,
  experience,
  milestones,
  nextThreshold,
  stats,
  thresholds,
} from '../troop-sheet-data.mjs'

const number = new Intl.NumberFormat(language, { useGrouping: 'always' })
const experienceProgress =
  (100 * (experience - thresholds[currentRank])) /
  (nextThreshold - thresholds[currentRank])
const statDifference = (rank, key) =>
  milestones.reduce(
    (total, entry) =>
      entry.stat === key
        ? total +
          entry.amount *
            (Number(entry.rank <= rank) - Number(entry.rank <= currentRank))
        : total,
    0,
  )
const signed = (amount) => (amount < 0 ? '−' + -amount : '+' + amount)

export function ProgressCard() {
  return (
    <Card elevation={0} className="observatory__xp">
      <CardContent>
        <div className="observatory__xp-heading">
          <Typography component="h2" variant="h2">
            {copy.experience}
          </Typography>
          <Typography variant="caption" color="secondary">
            {number.format(nextThreshold - experience)} XP {copy.remaining}
          </Typography>
        </div>
        <LinearProgress
          variant="determinate"
          value={experienceProgress}
          color="secondary"
          aria-label={`${copy.untilRank} ${currentRank + 1}`}
          aria-valuetext={`${number.format(experience)} / ${number.format(nextThreshold)} XP`}
        />
        <Typography variant="caption" color="text.secondary">
          {number.format(experience)} / {number.format(nextThreshold)} XP
        </Typography>
      </CardContent>
    </Card>
  )
}

export function ProfileChart({ rank }) {
  const values = stats.map(({ value, average }) => average ?? value)
  const metrics = stats.map(({ key, name, max }) => ({
    name: key === 'health' ? copy.healthShort : name,
    max,
    min: 0,
  }))
  const series = [
    {
      id: 'current',
      label: copy.currentStats,
      color: '#887ad5',
      data: values,
      fillArea: true,
    },
  ]
  if (rank !== currentRank) {
    series.push({
      id: 'preview',
      label: `${copy.rank} ${rank}`,
      color: '#256e52',
      data: stats.map(
        ({ key }, index) => values[index] + statDifference(rank, key),
      ),
    })
  }
  return (
    <Card component="figure" elevation={0} className="observatory__chart">
      <CardContent>
        <Typography component="figcaption" variant="h2">
          {copy.strengths}
        </Typography>
        <div className="observatory__radar">
          <RadarChart
            radar={{ metrics }}
            series={series}
            hideLegend
            skipAnimation
            divisions={3}
            shape="sharp"
            margin={{ top: 16, right: 68, bottom: 20, left: 68 }}
            aria-label={copy.strengthsLabel}
            sx={{ '& text': { fontSize: '0.72rem' } }}
          />
        </div>
        <div className="observatory__legend">
          <Typography component="span" variant="caption" color="primary">
            {copy.currentStats}
          </Typography>
          {rank !== currentRank && (
            <Typography component="span" variant="caption" color="secondary">
              {copy.rank} {rank}
            </Typography>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export function StatTable({ rank = currentRank, showComparison = false }) {
  return (
    <Card elevation={0} className="observatory__stats">
      <CardContent>
        <Typography component="h2" variant="h2">
          {showComparison
            ? text('Effet sur les statistiques', 'Stat changes')
            : copy.currentStats}
        </Typography>
        <Table
          size="small"
          aria-label={
            showComparison
              ? text(
                  'Valeurs actuelles et écarts de rang',
                  'Current values and rank differences',
                )
              : copy.currentStats
          }
        >
          {showComparison && (
            <TableHead>
              <TableRow>
                <TableCell>{text('Statistique', 'Attribute')}</TableCell>
                <TableCell align="right">{text('Actuel', 'Current')}</TableCell>
                <TableCell align="right">{text('Écart', 'Change')}</TableCell>
              </TableRow>
            </TableHead>
          )}
          <TableBody>
            {stats.map(({ key, name, value }) => {
              const difference = statDifference(rank, key)
              return (
                <TableRow key={key}>
                  <TableCell component="th" scope="row">
                    {name}
                  </TableCell>
                  <TableCell align="right">{value}</TableCell>
                  {showComparison && (
                    <TableCell
                      align="right"
                      className={
                        difference ? 'observatory__stat-change' : undefined
                      }
                    >
                      {difference ? signed(difference) : '—'}
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
