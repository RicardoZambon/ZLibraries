import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FileUploadComponent } from '@zambon-dev/ui/framework';
import { FormGroupComponent, FormService } from '@zambon-dev/ui/library';

/**
 * The field does no upload. Start yours on `filesAdded` and pass the progress back per file name.
 * Here a timer stands in for the HTTP request; with `HttpClient`, read the upload progress events.
 */
@Component({
  selector: 'example-file-upload-progress',
  imports: [FileUploadComponent, FormGroupComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form" class="p-4 max-w-xl">
      <lib-form-group>
        <framework-file-upload
          controlName="documents"
          label="Documents"
          [multiple]="true"
          [progress]="progress()"
          (fileRemoved)="stopUpload($event)"
          (filesAdded)="startUploads($event)"
        ></framework-file-upload>
      </lib-form-group>
    </form>
  `,
})
export class FileUploadProgressExample {
  protected readonly form = new FormGroup({
    documents: new FormControl<File[]>([], { nonNullable: true }),
  });

  /** Upload progress per file name, from 0 to 100. */
  protected readonly progress = signal<Record<string, number>>({});

  private readonly timers = new Map<string, ReturnType<typeof setInterval>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((timer) => clearInterval(timer)));
  }

  protected startUploads(files: File[]): void {
    for (const file of files) {
      this.setProgress(file.name, 0);
      const timer = setInterval(() => {
        const next = Math.min(100, (this.progress()[file.name] ?? 0) + 10);
        this.setProgress(file.name, next);
        if (next === 100) {
          this.stopUpload(file);
        }
      }, 300);
      this.timers.set(file.name, timer);
    }
  }

  protected stopUpload(file: File): void {
    clearInterval(this.timers.get(file.name));
    this.timers.delete(file.name);
  }

  private setProgress(name: string, value: number): void {
    this.progress.update((current) => ({ ...current, [name]: value }));
  }
}
