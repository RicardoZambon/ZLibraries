import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { SidebarComponent } from '@zambon-dev/ui/library';
import { SidebarExternalToggleExample } from '../../examples/sidebar/sidebar-external-toggle.example';
import { SidebarOverviewExample } from '../../examples/sidebar/sidebar-overview.example';

const meta: Meta<SidebarComponent> = {
  component: SidebarComponent,
  decorators: [moduleMetadata({ imports: [SidebarExternalToggleExample, SidebarOverviewExample] })],
  title: 'Library/Sidebar/Sidebar',
};
export default meta;
type Story = StoryObj<SidebarComponent>;

export const Primary: Story = {
  render: () => ({ template: `<example-sidebar-overview></example-sidebar-overview>` }),
};

/** `showToggle` off: the application's own button collapses the sidebar and carries its state. */
export const ExternalToggle: Story = {
  render: () => ({ template: `<example-sidebar-external-toggle></example-sidebar-external-toggle>` }),
};
