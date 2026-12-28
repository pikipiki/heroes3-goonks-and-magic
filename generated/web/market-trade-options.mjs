export function marketTradeOptions(resources, opposite, separator) {
  return resources.map((resource) => {
    const label = resource.name + separator + resource.balance
    const isDisabled = resource.id === opposite
    return { value: resource.id, label, disabled: isDisabled }
  })
}
