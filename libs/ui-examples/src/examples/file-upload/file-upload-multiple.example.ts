import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FileUploadComponent } from '@zambon-dev/ui/framework';
import { FormGroupComponent, FormService } from '@zambon-dev/ui/library';

/**
 * Up to three images or PDFs of at most 1 MB each, and at least one. A file that breaks a limit is
 * not added, and the field lists it with the reason. `validations` only needs your own rules.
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
          [validations]="{ required: 'Attach at least one file' }"
        ></framework-file-upload>
      </lib-form-group>
    </form>
  `,
})
export class FileUploadMultipleExample {
  protected readonly form = new FormGroup({
    attachments: new FormControl<File[]>([], { nonNullable: true, validators: [Validators.required] }),
  });
}
