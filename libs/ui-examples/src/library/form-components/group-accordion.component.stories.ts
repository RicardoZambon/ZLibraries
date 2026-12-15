import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { GroupAccordionComponent } from '@zambon-dev/ui/library';
import { GroupAccordionColumnsExample } from '../../examples/group-accordion/group-accordion-columns.example';
import { GroupAccordionOverviewExample } from '../../examples/group-accordion/group-accordion-overview.example';

const meta: Meta<GroupAccordionComponent> = {
  component: GroupAccordionComponent,
  decorators: [moduleMetadata({ imports: [GroupAccordionColumnsExample, GroupAccordionOverviewExample] })],
  title: 'Library/Form Components/Group Accordion',
};
export default meta;
type Story = StoryObj<GroupAccordionComponent>;

export const Primary: Story = {
  render: () => ({ template: `<example-group-accordion-overview></example-group-accordion-overview>` }),
};

/** Field groups in three columns: the accordion is 960px wide or more. */
export const Columns: Story = {
  render: () => ({ template: `<example-group-accordion-columns></example-group-accordion-columns>` }),
};

/** The same accordion in a 24rem pane: one column, on any screen width. */
export const ColumnsNarrowPane: Story = {
  name: 'Columns in a narrow pane',
  render: () => ({
    template: `<example-group-accordion-columns paneWidth="24rem"></example-group-accordion-columns>`,
  }),
};
