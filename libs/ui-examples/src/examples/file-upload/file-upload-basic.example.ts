import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FileUploadComponent } from '@zambon-dev/ui/framework';
import { FormGroupComponent, FormService } from '@zambon-dev/ui/library';

/**
 * One PDF file. The control holds the chosen `File`, or `null`. A new file replaces the old one.
 */
@Component({
  selector: 'example-file-upload-basic',
  imports: [FileUploadComponent, FormGroupComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form" class="p-4 max-w-xl">
      <lib-form-group>
        <framework-file-upload
          accept=".pdf"
          controlName="contract"
          label="Contract"
          notes="Sign the contract before you upload it."
          [validations]="{ required: 'Contract is required', fileType: 'Upload a PDF file' }"
        ></framework-file-upload>
      </lib-form-group>
    </form>
  `,
})
export class FileUploadBasicExample {
  protected readonly form = new FormGroup({
    contract: new FormControl<File | null>(null, { validators: [Validators.required] }),
  });
}
