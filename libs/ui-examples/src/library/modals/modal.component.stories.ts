import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { ModalComponent } from '@zambon-dev/ui/library';
import { expect, screen, waitFor, within } from 'storybook/test';
import { ModalBasicExample } from '../../examples/modal/modal-basic.example';
import { ModalErrorExample } from '../../examples/modal/modal-error.example';
import { ModalOpenExample } from '../../examples/modal/modal-open.example';
import { ModalStackedExample } from '../../examples/modal/modal-stacked.example';
import { ModalTopConfirmationExample } from '../../examples/modal/modal-top-confirmation.example';

const meta: Meta<ModalComponent> = {
  component: ModalComponent,
  decorators: [
    moduleMetadata({
      imports: [
        ModalBasicExample,
        ModalErrorExample,
        ModalOpenExample,
        ModalStackedExample,
        ModalTopConfirmationExample,
      ],
    }),
  ],
  title: 'Library/Modals/Simple Modal',
};
export default meta;
type Story = StoryObj<ModalComponent>;

export const Primary: Story = {
  render: () => ({ template: `<example-modal-basic></example-modal-basic>` }),
};

export const TopConfirmation: Story = {
  render: () => ({ template: `<example-modal-top-confirmation></example-modal-top-confirmation>` }),
};

export const ErrorDialog: Story = {
  render: () => ({ template: `<example-modal-error></example-modal-error>` }),
};

export const Stacked: Story = {
  render: () => ({ template: `<example-modal-stacked></example-modal-stacked>` }),
};

/** Already open with content taller than the screen, so the accessibility check sees the scrolling body. */
export const LongContent: Story = {
  play: async ({ canvasElement, userEvent }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Review terms' }));
    const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Terms of use' });
    await waitFor(() => expect(dialog.querySelector('.modal-body')).toHaveAttribute('tabindex', '0'));
  },
  render: () => ({ template: `<example-modal-stacked></example-modal-stacked>` }),
};

/** Already open, so the style snapshot and a theme review see the dialog without a click. */
export const Open: Story = {
  render: () => ({ template: `<example-modal-open></example-modal-open>` }),
};
