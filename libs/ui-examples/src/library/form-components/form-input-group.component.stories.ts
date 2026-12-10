import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { FormInputGroupComponent } from '@zambon-dev/ui/library';
import { expect, userEvent } from 'storybook/test';
import { FormInputGroupBasicExample } from '../../examples/form-input-group/form-input-group-basic.example';
import { FormInputGroupStandaloneExample } from '../../examples/form-input-group/form-input-group-standalone.example';
import { FormInputGroupTypesExample } from '../../examples/form-input-group/form-input-group-types.example';
import { FormInputGroupValidationExample } from '../../examples/form-input-group/form-input-group-validation.example';

const meta: Meta<FormInputGroupComponent> = {
  component: FormInputGroupComponent,
  decorators: [
    moduleMetadata({
      imports: [
        FormInputGroupBasicExample,
        FormInputGroupStandaloneExample,
        FormInputGroupTypesExample,
        FormInputGroupValidationExample,
      ],
    }),
  ],
  title: 'Library/Form Components/Form Input Group',
};
export default meta;
type Story = StoryObj<FormInputGroupComponent>;

export const Primary: Story = {
  render: () => ({ template: `<example-form-input-group-basic></example-form-input-group-basic>` }),
};

export const FieldTypes: Story = {
  render: () => ({ template: `<example-form-input-group-types></example-form-input-group-types>` }),
};

/**
 * The switch reached with the keyboard. It shows the fields' focus ring, drawn from the focus tokens.
 * The play function checks the ring against those tokens.
 */
export const SwitchKeyboardFocus: Story = {
  name: 'Switch keyboard focus',
  render: () => ({ template: `<example-form-input-group-types></example-form-input-group-types>` }),
  play: async ({ canvasElement }) => {
    const toggle = canvasElement.querySelector<HTMLInputElement>('input.switch');
    if (!toggle) throw new Error('The field types example has no switch');

    for (let step = 0; step < 30 && document.activeElement !== toggle; step++) {
      await userEvent.tab();
    }
    await expect(toggle).toHaveFocus();
    await expect(toggle.matches(':focus-visible')).toBe(true);
    // The field animates its outline; measure where it ends.
    toggle.getAnimations().forEach((animation) => animation.finish());

    // What the focus tokens resolve to in the current theme.
    const probe = document.createElement('div');
    probe.style.outline = 'var(--focus-ring-width) solid var(--color-focus-ring)';
    // Plus the switch's 2px gap, which keeps the ring apart from a checked switch of the same colour.
    probe.style.outlineOffset = 'calc(var(--focus-ring-offset) + 2px)';
    canvasElement.appendChild(probe);
    const tokens = getComputedStyle(probe);
    const ring = getComputedStyle(toggle);

    await expect(ring.outlineStyle).toBe('solid');
    await expect(ring.outlineWidth).toBe(tokens.outlineWidth);
    await expect(ring.outlineColor).toBe(tokens.outlineColor);
    await expect(ring.outlineOffset).toBe(tokens.outlineOffset);
    // No second ring from the forms plugin, with its white gap.
    await expect(ring.boxShadow).toBe('none');
    probe.remove();
  },
};

export const ValidationErrors: Story = {
  render: () => ({ template: `<example-form-input-group-validation></example-form-input-group-validation>` }),
};

/** Outside a form view, such as a sign-in page: `[formControl]` and `[(ngModel)]`, no `FormService`. */
export const StandaloneUse: Story = {
  name: 'Standalone use',
  render: () => ({ template: `<example-form-input-group-standalone></example-form-input-group-standalone>` }),
};
