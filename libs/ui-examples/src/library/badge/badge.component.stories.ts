import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { BadgeComponent } from '@zambon-dev/ui/library';
import { BadgeInRowsExample } from '../../examples/badge/badge-in-rows.example';
import { BadgeIntentsExample } from '../../examples/badge/badge-intents.example';

const meta: Meta<BadgeComponent> = {
  component: BadgeComponent,
  decorators: [moduleMetadata({ imports: [BadgeInRowsExample, BadgeIntentsExample] })],
  title: 'Library/Badge/Badge',
};
export default meta;
type Story = StoryObj<BadgeComponent>;

/** The six intents side by side, plain and with a dot. The intent says what the status means. */
export const Primary: Story = {
  render: () => ({ template: `<example-badge-intents></example-badge-intents>` }),
};

/** A status column in a list of rows. Each badge has an icon that repeats what its text says. */
export const InRows: Story = {
  render: () => ({ template: `<example-badge-in-rows></example-badge-in-rows>` }),
};
