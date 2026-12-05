import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FileUploadComponent } from '@zambon-dev/ui/framework';
import { FormGroupComponent, FormService } from '@zambon-dev/ui/library';

/**
 * Up to three images or PDFs of at most 1 MB each. A file that breaks a limit is not added. The
 * field lists it with the reason, and `validations` shows your message for the error it set.
 */
@Component({
  selector: 'example-file-upload-multiple',
  imports: [FileUploadComponent, FormGroupComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form" class="p-4 max-w-xl">
      <lib-form-group>
        <framework-file-upload
          accept="image/*,.pdf"
          controlName="attachments"
          label="Attachments"
          [maxFiles]="3"
          [maxFileSize]="1024 * 1024"
          [multiple]="true"
          [validations]="{
            fileSize: 'Each file must be 1 MB or smaller',
            fileType: 'Only images and PDF files are accepted',
            maxFiles: 'Attach at most three files',
          }"
        ></framework-file-upload>
      </lib-form-group>
    </form>
  `,
})
export class FileUploadMultipleExample {
  protected readonly form = new FormGroup({
    attachments: new FormControl<File[]>([], { nonNullable: true }),
  });
}
