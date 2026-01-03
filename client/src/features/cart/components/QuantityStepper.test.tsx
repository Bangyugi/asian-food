import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { QuantityStepper } from './QuantityStepper';

describe('QuantityStepper', () => {
  it('renders quantity value', () => {
    render(
      <QuantityStepper quantity={3} onIncrement={vi.fn()} onDecrement={vi.fn()} />
    );
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('renders increment button', () => {
    render(
      <QuantityStepper quantity={1} onIncrement={vi.fn()} onDecrement={vi.fn()} />
    );
    expect(screen.getByLabelText(/increase quantity/i)).toBeInTheDocument();
  });

  it('renders decrement button', () => {
    render(
      <QuantityStepper quantity={1} onIncrement={vi.fn()} onDecrement={vi.fn()} />
    );
    expect(screen.getByLabelText(/decrease quantity/i)).toBeInTheDocument();
  });

  it('calls onIncrement when plus button is clicked', async () => {
    const user = userEvent.setup();
    const onIncrement = vi.fn();
    render(
      <QuantityStepper quantity={1} onIncrement={onIncrement} onDecrement={vi.fn()} />
    );

    await user.click(screen.getByLabelText(/increase quantity/i));
    expect(onIncrement).toHaveBeenCalledTimes(1);
  });

  it('calls onDecrement when minus button is clicked', async () => {
    const user = userEvent.setup();
    const onDecrement = vi.fn();
    render(
      <QuantityStepper quantity={2} onIncrement={vi.fn()} onDecrement={onDecrement} />
    );

    await user.click(screen.getByLabelText(/decrease quantity/i));
    expect(onDecrement).toHaveBeenCalledTimes(1);
  });

  it('disables decrement button when quantity equals min', () => {
    render(
      <QuantityStepper quantity={1} onIncrement={vi.fn()} onDecrement={vi.fn()} min={1} />
    );

    const decrementButton = screen.getByLabelText(/decrease quantity/i);
    expect(decrementButton).toBeDisabled();
  });

  it('does not disable decrement button when quantity is above min', () => {
    render(
      <QuantityStepper quantity={2} onIncrement={vi.fn()} onDecrement={vi.fn()} min={1} />
    );

    const decrementButton = screen.getByLabelText(/decrease quantity/i);
    expect(decrementButton).not.toBeDisabled();
  });

  it('uses default min of 1', () => {
    render(
      <QuantityStepper quantity={1} onIncrement={vi.fn()} onDecrement={vi.fn()} />
    );

    const decrementButton = screen.getByLabelText(/decrease quantity/i);
    expect(decrementButton).toBeDisabled();
  });
});
