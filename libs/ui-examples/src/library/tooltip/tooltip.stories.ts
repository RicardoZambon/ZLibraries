import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { TooltipDirective } from '@zambon-dev/ui/library';
import { TooltipOverviewExample } from '../../examples/tooltip/tooltip-overview.example';
import { TooltipPositionsExample } from '../../examples/tooltip/tooltip-positions.example';
import { TooltipTranslationExample } from '../../examples/tooltip/tooltip-translation.example';

const meta: Meta<TooltipDirective> = {
  component: TooltipDirective,
  decorators: [
    moduleMetadata({
      imports: [TooltipOverviewExample, TooltipPositionsExample, TooltipTranslationExample],
    }),
  ],
  title: 'Library/Tooltip/Tooltip',
};
export default meta;
type Story = StoryObj<TooltipDirective>;

/** Hints on a toolbar of icon-only buttons. Each button still has its own `ariaLabel`. */
export const Overview: Story = {
  render: () => ({ template: `<example-tooltip-overview></example-tooltip-overview>` }),
};

/** The four preferred sides. The tooltip flips when there is no room. */
export const Positions: Story = {
  render: () => ({ template: `<example-tooltip-positions></example-tooltip-positions>` }),
};

/** A translation key as the hint, with `tooltipDisabled` and `tooltipDelay`. */
export const Translation: Story = {
  render: () => ({ template: `<example-tooltip-translation></example-tooltip-translation>` }),
};
