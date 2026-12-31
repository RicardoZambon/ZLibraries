import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { NumberInputComponent } from '@zambon-dev/ui/library';
import { expect, waitFor, within } from 'storybook/test';
import { NumberInputCurrencyExample } from '../../examples/number-input/number-input-currency.example';
import { NumberInputOverviewExample } from '../../examples/number-input/number-input-overview.example';
import { NumberInputPercentExample } from '../../examples/number-input/number-input-percent.example';

/**
 * A number field that shows and reads numbers in the application's language. The form value is a
 * plain `number`, or `null`.
 */
const meta: Meta<NumberInputComponent> = {
  component: NumberInputComponent,
  decorators: [
    moduleMetadata({
      imports: [NumberInputCurrencyExample, NumberInputOverviewExample, NumberInputPercentExample],
    }),
  ],
  title: 'Library/Form Components/Number Input',
};
export default meta;
type Story = StoryObj<NumberInputComponent>;

/** An integer field and a field with three decimals and a unit. */
export const Primary: Story = {
  render: () => ({ template: `<example-number-input-overview></example-number-input-overview>` }),
};

/**
 * Focus removes the thousands separators and keeps the text selected, so typing replaces the number.
 * Checked here as well as in the unit spec, because jsdom and browsers move the caret differently.
 */
export const KeepsSelectionOnFocus: Story = {
  play: async ({ canvasElement }) => {
    const field: HTMLInputElement = within(canvasElement).getByLabelText('Quantity');
    // What Tab does: the text is selected before the field renders without separators.
    field.focus();
    field.select();
    await waitFor(() => expect(field.value).toBe('1200'));
    await expect([field.selectionStart, field.selectionEnd]).toEqual([0, 4]);
  },
  render: () => ({ template: `<example-number-input-overview></example-number-input-overview>` }),
};

/** Amounts with a currency symbol and the currency's decimals. */
export const Currency: Story = {
  render: () => ({ template: `<example-number-input-currency></example-number-input-currency>` }),
};

/** A percentage with `min` and `max`, and their messages. */
export const PercentWithLimits: Story = {
  render: () => ({ template: `<example-number-input-percent></example-number-input-percent>` }),
};
