const covers = ({ x: left, y: top, w: width, h: height }) =>
  function contains({ x: across, y: down }) {
    const inWidth = across >= left && across <= left + width
    return inWidth && down >= top && down <= top + height
  }
export function createNewBuilding(onHighlight) {
  let current = null
  function forget() {
    current = null
    onHighlight(null)
  }
  return {
    forget,
    get shown() {
      return !!current
    },
    show(town, building) {
      current = { ...building, town }
      onHighlight(building.id)
    },
    pressCard(building) {
      if (current?.id === building) forget()
    },
    pressScene(point) {
      if (current?.rect && covers(current.rect)(point)) forget()
    },
    enterTown(town) {
      if (current && current.town !== town) forget()
    },
  }
}
