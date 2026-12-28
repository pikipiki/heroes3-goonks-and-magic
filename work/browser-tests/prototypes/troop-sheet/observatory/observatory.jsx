import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button,
  Card,
  CardMedia,
  CardContent,
  Chip,
  CssBaseline,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Slider,
  Typography,
} from '@mui/material'
import { ThemeProvider } from '@mui/material/styles'
import { copy, language, text } from '../troop-sheet-copy.mjs'
import {
  currentRank,
  experience,
  formatExperience,
  maxRank,
  milestones,
  thresholds,
} from '../troop-sheet-data.mjs'
import { ProfileChart, ProgressCard, StatTable } from './analysis.jsx'
import { theme } from '../styles/theme.mts'

const marks = [
  { value: 0, label: '0' },
  { value: currentRank, label: text('Actuel · 4', 'Current · 4') },
  { value: maxRank, label: String(maxRank) },
]

function Story({ open, onClose }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="story-title"
    >
      <DialogTitle id="story-title">{copy.description}</DialogTitle>
      <DialogContent dividers>
        <Typography paragraph>
          {text(
            'Armure impériale de peluche et coups de nez au corps à corps. Paingpaing porte sa couronne jusque sur le champ de bataille, où on le reconnaît à ses épaulières dorées et à sa cape brodée.',
            'Imperial plush armor and close-range nose strikes. Paingpaing wears his crown on the battlefield, where his golden shoulder plates and embroidered cape make him easy to recognize.',
          )}
        </Typography>
        <Typography paragraph>
          {text(
            'Les chroniques de la cour racontent que ses gardes lui ont offert une épée de cérémonie pour son couronnement. Il l’a laissée au palais. Depuis, son portrait officiel le montre les mains libres et le nez levé, en souvenir de cette tradition impériale.',
            'The court chronicles say his guards gave him a ceremonial sword for his coronation. He left it at the palace. His official portrait has shown him ever since with empty hands and his nose held high, in honor of that imperial tradition.',
          )}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{text('Fermer', 'Close')}</Button>
      </DialogActions>
    </Dialog>
  )
}

function Artwork() {
  return (
    <Card component="figure" elevation={0} className="observatory__portrait">
      <CardMedia component="img" image="/portrait.png" alt={copy.artwork} />
      <Chip
        component="figcaption"
        size="small"
        className="observatory__portrait-label"
        label={text('334 créatures', '334 creatures')}
      />
    </Card>
  )
}

function RankDock({ rank, onChange }) {
  const remaining = Math.max(0, thresholds[rank] - experience)
  const label =
    rank === currentRank
      ? copy.current
      : rank < currentRank
        ? copy.achieved
        : copy.preview
  const powers = milestones.filter(
    ({ power, rank: milestone }) => power && milestone <= rank,
  )
  return (
    <Paper
      component="section"
      elevation={0}
      className="observatory__dock"
      aria-labelledby="dock-title"
    >
      <div className="observatory__dock-heading">
        <Typography component="h2" variant="h2" id="dock-title">
          {text('Simuler un rang', 'Preview a rank')}
        </Typography>
        <Typography color="primary" variant="subtitle1">
          {copy.rank} {rank}
        </Typography>
      </div>
      <Slider
        value={rank}
        min={0}
        max={maxRank}
        step={1}
        marks={marks}
        aria-labelledby="dock-title"
        getAriaValueText={(value) => `${copy.rank} ${value}`}
        onChange={(event, value) => onChange(value)}
      />
      <Typography
        className="observatory__rank-feedback"
        variant="caption"
        aria-live="polite"
      >
        {copy.rank} {rank} · {label}
        {remaining > 0 && ` · ${formatExperience(remaining)} ${copy.remaining}`}
        {powers.map(({ power }) => (
          <React.Fragment key={power}> · {power}</React.Fragment>
        ))}
      </Typography>
    </Paper>
  )
}

function SpecialAbilities() {
  return (
    <Card elevation={0} className="observatory__abilities">
      <CardContent>
        <Typography component="h2" variant="h2">
          {text('Capacités spéciales', 'Special abilities')}
        </Typography>
        <div className="observatory__ability">
          <Typography component="h3" variant="subtitle1">
            {text('Double frappe', 'Double strike')}
          </Typography>
          <Typography color="text.secondary" variant="body2">
            {text('Attaque deux fois.', 'Attacks twice.')}
          </Typography>
        </div>
      </CardContent>
    </Card>
  )
}

function ExperienceDialog({ open, onClose }) {
  const [rank, setRank] = useState(maxRank)
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      aria-labelledby="experience-title"
    >
      <DialogTitle id="experience-title">{copy.experience}</DialogTitle>
      <DialogContent dividers className="observatory__experience">
        <ProgressCard />
        <RankDock rank={rank} onChange={setRank} />
        <div className="observatory__comparison">
          <ProfileChart rank={rank} />
          <StatTable rank={rank} showComparison />
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{text('Fermer', 'Close')}</Button>
      </DialogActions>
    </Dialog>
  )
}

function Observatory() {
  const [dialog, setDialog] = useState(null)
  const closeDialog = () => setDialog(null)
  const experienceEnabled =
    new URLSearchParams(location.search).get('xp') !== 'off'
  return (
    <main className="observatory" aria-labelledby="troop-name">
      <header className="observatory__heading">
        <div>
          <Typography component="p" variant="caption" color="primary">
            {text('Fiche de troupe', 'Troop sheet')}
          </Typography>
          <Typography component="h1" variant="h1" id="troop-name">
            Paingpaing
          </Typography>
          <Typography color="text.secondary" variant="body2">
            {text('Empereur des nez', 'Emperor of Noses')}
          </Typography>
        </div>
        <Button variant="outlined" onClick={() => setDialog('story')}>
          {copy.description}
        </Button>
      </header>
      <div className="observatory__content">
        <Artwork />
        <StatTable />
        <SpecialAbilities />
        {experienceEnabled && (
          <Button
            className="observatory__experience-trigger"
            onClick={() => setDialog('experience')}
          >
            {copy.experience}
          </Button>
        )}
      </div>
      <Story open={dialog === 'story'} onClose={closeDialog} />
      {experienceEnabled && (
        <ExperienceDialog
          open={dialog === 'experience'}
          onClose={closeDialog}
        />
      )}
    </main>
  )
}

document.documentElement.lang = language
document.title = text(
  'Paingpaing · Fiche de troupe',
  'Paingpaing · Troop sheet',
)
createRoot(document.querySelector('#observatory')).render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <Observatory />
  </ThemeProvider>,
)
