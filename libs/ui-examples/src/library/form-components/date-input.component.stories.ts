import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { DateInputComponent } from '@zambon-dev/ui/library';
import { DateInputDatetimeExample } from '../../examples/date-input/date-input-datetime.example';
import { DateInputLanguageExample } from '../../examples/date-input/date-input-language.example';
import { DateInputOverviewExample } from '../../examples/date-input/date-input-overview.example';
import { DateInputRangeExample } from '../../examples/date-input/date-input-range.example';
import { DateInputValidationExample } from '../../examples/date-input/date-input-validation.example';

/**
 * A date field, or a date and time field, that shows and reads dates in the application's
 * language. The form value keeps the native shape: `yyyy-MM-dd` or `yyyy-MM-ddTHH:mm`.
 */
const meta: Meta<DateInputComponent> = {
  component: DateInputComponent,
  decorators: [
    moduleMetadata({
      imports: [
        DateInputDatetimeExample,
        DateInputLanguageExample,
        DateInputOverviewExample,
        DateInputRangeExample,
        DateInputValidationExample,
      ],
    }),
  ],
  title: 'Library/Form Components/Date Input',
};
export default meta;
type Story = StoryObj<DateInputComponent>;

/** A date field. Type a date, or open the calendar with Alt+Down or the calendar button. */
export const Primary: Story = {
  render: () => ({ template: `<example-date-input-overview></example-date-input-overview>` }),
};

/** A date and a time, in the shape of the native `datetime-local` input. */
export const DateTime: Story = {
  render: () => ({ template: `<example-date-input-datetime></example-date-input-datetime>` }),
};

/** `min` and `max`, with messages for `dateMin`, `dateMax` and `dateInvalid`. */
export const MinAndMax: Story = {
  render: () => ({ template: `<example-date-input-validation></example-date-input-validation>` }),
};

/** Two fields, where the end's `min` is the start's value. */
export const DateRange: Story = {
  render: () => ({ template: `<example-date-input-range></example-date-input-range>` }),
};

/** The same values in English and in Portuguese. */
export const LanguageSwitch: Story = {
  render: () => ({ template: `<example-date-input-language></example-date-input-language>` }),
};
