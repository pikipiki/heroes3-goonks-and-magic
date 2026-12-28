import { Box } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { StorageSizesProps } from './StorageSizes.types'

export function StorageSizes({ sizes }: StorageSizesProps): ReactNode {
  return (
    <Box component="dl" className="storage-sizes">
      {sizes.map(({ name, size }) => (
        <Box key={name}>
          <Box component="dt">{name}</Box>
          <Box component="dd">{size}</Box>
        </Box>
      ))}
    </Box>
  )
}
