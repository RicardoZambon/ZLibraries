import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { RibbonComponent } from '@zambon-dev/ui/library';
import { RibbonContentSizedParentExample } from '../../examples/ribbon/ribbon-content-sized-parent.example';
import { RibbonOverviewExample } from '../../examples/ribbon/ribbon-overview.example';
import { setRootTokens, TOUCH_FLOATING_SURFACE } from '../floating-surface-tokens';

const meta: Meta<RibbonComponent> = {
  component: RibbonComponent,
  decorators: [moduleMetadata({ imports: [RibbonContentSizedParentExample, RibbonOverviewExample] })],
  title: 'Library/Ribbon/Ribbon',
};
export default meta;
type Story = StoryObj<RibbonComponent>;

/**
 * The one layout `lib-ribbon` does not support, kept so a collapsed bar is one search away from its
 * cause. The example file explains why.
 */
export const CollapsesInAContentSizedParent: Story = {
  render: () => ({ template: `<example-ribbon-content-sized-parent></example-ribbon-content-sized-parent>` }),
};

export const Primary: Story = {
  render: () => ({ template: `<example-ribbon-overview></example-ribbon-overview>` }),
};

/** The split button's menu, open. */
export const MenuOpen: Story = {
  ...Primary,
  play: async ({ canvasElement }) => {
    const chevron = canvasElement.querySelector<HTMLElement>('lib-ribbon-button .button-dropdown');
    if (!chevron) throw new Error('No split button on the page');
    chevron.click();
    await new Promise((resolve) => setTimeout(resolve, 100));
  },
};

/**
 * The same menu with the floating-surface tokens overridden on the document root: a wider gap,
 * 44px rows and rounder corners. Every other popover would follow the same values.
 */
export const MenuWithTokensOverridden: Story = {
  ...MenuOpen,
  beforeEach: () => setRootTokens(TOUCH_FLOATING_SURFACE),
};
