import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { ToastComponent } from '@zambon-dev/ui/framework';
import { ToastIntentsExample } from '../../examples/toast/toast-intents.example';
import { ToastParamsExample } from '../../examples/toast/toast-params.example';
import { ToastPersistentExample } from '../../examples/toast/toast-persistent.example';

const meta: Meta<ToastComponent> = {
  component: ToastComponent,
  decorators: [moduleMetadata({ imports: [ToastIntentsExample, ToastParamsExample, ToastPersistentExample] })],
  title: 'Framework/Toast',
};
export default meta;
type Story = StoryObj<ToastComponent>;

/**
 * One button per intent. Success, info and warning close after five seconds. An error stays until
 * the user closes it.
 */
export const Intents: Story = {
  render: () => ({ template: `<example-toast-intents></example-toast-intents>` }),
};

/** An error with a title stays until it is closed, by the user or from code with its id. */
export const PersistentError: Story = {
  render: () => ({ template: `<example-toast-persistent></example-toast-persistent>` }),
};

/** The message is a translation key, and `params` fills its placeholders. */
export const WithParams: Story = {
  render: () => ({ template: `<example-toast-params></example-toast-params>` }),
};
