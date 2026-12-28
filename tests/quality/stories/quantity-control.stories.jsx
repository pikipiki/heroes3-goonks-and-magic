import React, {useState} from 'react';
import {expect, fireEvent, within} from 'storybook/test';
import {HeroesPanel, QuantityControl} from '../../../src/components/game/heroes-kit.mts';

function QuantityExample({label, max}) {
  const [quantity, setQuantity] = useState(1);
  return <HeroesPanel title={label}>
    <QuantityControl label={label} value={quantity} max={max} onChange={setQuantity} />
  </HeroesPanel>;
}

export default {
  title: 'Recrutement/Quantité',
  component: QuantityControl,
  render: (argumentsList) => <QuantityExample {...argumentsList} />,
  args: {label: 'Quantité', max: 8},
};

async function exerciseQuantity({args, canvasElement, userEvent}) {
  const canvas = within(canvasElement);
  const field = canvas.getByRole('spinbutton', {name: args.label});
  const slider = canvas.getByRole('slider', {name: args.label});
  await userEvent.click(field);
  await fireEvent.change(field, {target: {value: '2'}});
  await expect(field).toHaveValue(2);
  await expect(slider).toHaveAttribute('aria-valuenow', '2');
  await userEvent.tab();
  await expect(slider).toHaveFocus();
  await userEvent.keyboard('{End}');
  await expect(field).toHaveValue(8);
}

export const StockDisponible = {play: exerciseQuantity};
export const AvailableStock = {args: {label: 'Quantity'}, play: exerciseQuantity};
export const StockEpuise = {
  args: {max: 0},
  async play({args, canvasElement}) {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('spinbutton', {name: args.label})).toBeDisabled();
    await expect(canvas.getByRole('slider', {name: args.label})).toBeDisabled();
  },
};
