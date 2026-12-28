export function marketTradeSelection<
  Selection extends {
    give: string | number
    receive: string | number
    amount: number
  },
  Field extends 'give' | 'receive' | 'amount',
>(selection: Selection, field: Field, next: Selection[Field]): Selection {
  return { ...selection, [field]: next }
}
