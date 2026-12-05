import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { FileUploadComponent } from '@zambon-dev/ui/framework';
import { FileUploadBasicExample } from '../../examples/file-upload/file-upload-basic.example';
import { FileUploadMultipleExample } from '../../examples/file-upload/file-upload-multiple.example';
import { FileUploadProgressExample } from '../../examples/file-upload/file-upload-progress.example';

const meta: Meta<FileUploadComponent> = {
  component: FileUploadComponent,
  decorators: [
    moduleMetadata({ imports: [FileUploadBasicExample, FileUploadMultipleExample, FileUploadProgressExample] }),
  ],
  title: 'Framework/File Upload',
};
export default meta;
type Story = StoryObj<FileUploadComponent>;

export const Primary: Story = {
  render: () => ({ template: `<example-file-upload-basic></example-file-upload-basic>` }),
};

/** Several files with a type, size and count limit. A file that breaks one is listed with the reason. */
export const MultipleWithLimits: Story = {
  render: () => ({ template: `<example-file-upload-multiple></example-file-upload-multiple>` }),
};

/** The consumer uploads and passes the progress back per file name. A timer stands in for the request. */
export const UploadProgress: Story = {
  render: () => ({ template: `<example-file-upload-progress></example-file-upload-progress>` }),
};
