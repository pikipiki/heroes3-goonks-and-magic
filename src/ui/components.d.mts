import type { SelectProps } from '@mui/material/Select'
import type { ComponentType, ReactNode, SyntheticEvent } from 'react'

export { default as Button } from '@mui/material/Button'
export { default as IconButton } from '@mui/material/IconButton'
export { default as MenuItem } from '@mui/material/MenuItem'
export { default as Menu } from '@mui/material/Menu'
export { default as Radio } from '@mui/material/Radio'
export { default as RadioGroup } from '@mui/material/RadioGroup'
export { default as Checkbox } from '@mui/material/Checkbox'
export { default as TextField } from '@mui/material/TextField'
export { default as Slider } from '@mui/material/Slider'
export { default as Rating } from '@mui/material/Rating'
export { default as Tabs } from '@mui/material/Tabs'
export { default as Tab } from '@mui/material/Tab'
export { default as Stack } from '@mui/material/Stack'
export { default as Box } from '@mui/material/Box'
export { default as Toolbar } from '@mui/material/Toolbar'
export { default as Typography } from '@mui/material/Typography'
export { default as Paper } from '@mui/material/Paper'
export { default as Portal } from '@mui/material/Portal'
export { default as Card } from '@mui/material/Card'
export { default as CardContent } from '@mui/material/CardContent'
export { default as Dialog } from '@mui/material/Dialog'
export { default as DialogTitle } from '@mui/material/DialogTitle'
export { default as DialogContent } from '@mui/material/DialogContent'
export { default as DialogActions } from '@mui/material/DialogActions'
export { default as DialogContentText } from '@mui/material/DialogContentText'
export { default as Alert } from '@mui/material/Alert'
export { default as Chip } from '@mui/material/Chip'
export { default as Tooltip } from '@mui/material/Tooltip'
export { default as CircularProgress } from '@mui/material/CircularProgress'
export { default as LinearProgress } from '@mui/material/LinearProgress'
export { default as Table } from '@mui/material/Table'
export { default as TableHead } from '@mui/material/TableHead'
export { default as TableBody } from '@mui/material/TableBody'
export { default as TableRow } from '@mui/material/TableRow'
export { default as TableCell } from '@mui/material/TableCell'
export { default as Accordion } from '@mui/material/Accordion'
export { default as AccordionSummary } from '@mui/material/AccordionSummary'
export { default as AccordionDetails } from '@mui/material/AccordionDetails'
export { default as Grid } from '@mui/material/Grid'
export { default as Avatar } from '@mui/material/Avatar'
export { default as CardActionArea } from '@mui/material/CardActionArea'
export { default as CardActions } from '@mui/material/CardActions'
export { default as List } from '@mui/material/List'
export { default as ListItem } from '@mui/material/ListItem'
export { default as ListItemText } from '@mui/material/ListItemText'
export { default as Divider } from '@mui/material/Divider'
export { default as FormControlLabel } from '@mui/material/FormControlLabel'
export { default as FormControl } from '@mui/material/FormControl'
export { default as FormLabel } from '@mui/material/FormLabel'
export { default as FormHelperText } from '@mui/material/FormHelperText'
export { default as InputLabel } from '@mui/material/InputLabel'
export { default as Input } from '@mui/material/Input'
export { default as InputBase } from '@mui/material/InputBase'
export { default as Link } from '@mui/material/Link'
export { ThemeProvider } from '@mui/material/styles'
export { default as Stepper } from '@mui/material/Stepper'
export { default as Step } from '@mui/material/Step'
export { default as StepButton } from '@mui/material/StepButton'
export { default as StepLabel } from '@mui/material/StepLabel'
export { default as SvgIcon } from '@mui/material/SvgIcon'
export { RadarChart } from '@mui/x-charts/RadarChart'

export declare const Select: ComponentType<
  SelectProps<string> & { readonly menuDirection?: 'auto' | 'down' | 'up' }
>

export interface VerticalTabEntry<Value extends string> {
  readonly value: Value
  readonly label: ReactNode
  readonly id?: string
  readonly controls?: string
  readonly disabled?: boolean
  readonly onClick?: () => void
}

export interface VerticalTabsProps<Value extends string> {
  readonly value: Value
  readonly onChange?: (event: SyntheticEvent, value: Value) => void
  readonly items: readonly VerticalTabEntry<Value>[]
  readonly label: string
  readonly className?: string
  readonly orientation?: 'horizontal' | 'responsive' | 'vertical'
  readonly indicatorSide?: 'left' | 'right'
}

export declare function VerticalTabs<Value extends string>(
  props: VerticalTabsProps<Value>,
): ReactNode
export { default as useMediaQuery } from '@mui/material/useMediaQuery'
