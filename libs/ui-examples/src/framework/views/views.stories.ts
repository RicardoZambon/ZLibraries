import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { TabsComponent } from '@zambon-dev/ui/framework';
import { TabsBreadcrumbsExample } from '../../examples/tabs/tabs-breadcrumbs.example';

const meta: Meta<TabsComponent> = {
  component: TabsComponent,
  decorators: [moduleMetadata({ imports: [TabsBreadcrumbsExample] })],
  title: 'Framework/Views',
};
export default meta;
type Story = StoryObj<TabsComponent>;

export const TabsWithBreadcrumbs: Story = {
  render: () => ({ template: `<example-tabs-breadcrumbs></example-tabs-breadcrumbs>` }),
};

/**
 * `--tabs-item-active-border` set to the panel's edge: the active tab and the panel draw one outline.
 * Both use a strong line here, because the default `--tabs-border` is a pale rim meant for a
 * coloured backdrop and does not show on white.
 */
export const TabsWithActiveBorder: Story = {
  render: () => ({
    template: `
      <div style="--tabs-border: var(--color-line-strong); --tabs-item-active-border: var(--tabs-border)">
        <example-tabs-breadcrumbs></example-tabs-breadcrumbs>
      </div>
    `,
  }),
};
