import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { SkeletonComponent } from '@zambon-dev/ui/library';
import { SkeletonCardExample } from '../../examples/skeleton/skeleton-card.example';
import { SkeletonShapesExample } from '../../examples/skeleton/skeleton-shapes.example';

const meta: Meta<SkeletonComponent> = {
  component: SkeletonComponent,
  decorators: [moduleMetadata({ imports: [SkeletonCardExample, SkeletonShapesExample] })],
  title: 'Library/Skeleton/Skeleton',
};
export default meta;
type Story = StoryObj<SkeletonComponent>;

/** The three shapes: lines of text, a block and a circle, at their default and at custom sizes. */
export const Primary: Story = {
  render: () => ({ template: `<example-skeleton-shapes></example-skeleton-shapes>` }),
};

/** A card placeholder composed from skeletons. The card carries `aria-busy` while it loads. */
export const CardPlaceholder: Story = {
  render: () => ({ template: `<example-skeleton-card></example-skeleton-card>` }),
};
