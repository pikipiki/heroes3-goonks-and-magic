export interface BuildingArea {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface NewBuilding {
  readonly id: number
  readonly rect?: BuildingArea
}

interface Point {
  readonly x: number
  readonly y: number
}

const covers = ({ x: left, y: top, w: width, h: height }: BuildingArea) =>
  function contains({ x: across, y: down }: Point) {
    const inWidth = across >= left && across <= left + width

    return inWidth && down >= top && down <= top + height
  }

export function createNewBuilding(
  onHighlight: (building: number | null) => void,
) {
  let current: (NewBuilding & { readonly town: number | undefined }) | null =
    null

  function forget() {
    current = null
    onHighlight(null)
  }

  return {
    forget,
    get shown() {
      return !!current
    },
    show(town: number | undefined, building: NewBuilding) {
      current = { ...building, town }
      onHighlight(building.id)
    },
    pressCard(building: number) {
      if (current?.id === building) forget()
    },
    pressScene(point: Point) {
      if (current?.rect && covers(current.rect)(point)) forget()
    },
    enterTown(town: number | undefined) {
      if (current && current.town !== town) forget()
    },
  }
}
