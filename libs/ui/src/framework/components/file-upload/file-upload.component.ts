import {
  Component,
  computed,
  inject,
  input,
  InputSignal,
  OnInit,
  output,
  OutputEmitterRef,
  Signal,
  signal,
  WritableSignal,
} from '@angular/core';
import { FormControl, FormGroup, FormGroupDirective, FormGroupName, ValidationErrors } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { BaseComponent, FormInputGroupComponent, FormService, LocaleService } from '@zambon-dev/ui/library';
import { takeUntil } from 'rxjs';

/** Why a chosen file was not added. Each reason is also the key of the error set on the control. */
export type FileUploadRejectionReason = 'fileSize' | 'fileType' | 'maxFiles';

/** A file the user chose that was not added, and why. */
export interface FileUploadRejection {
  /** The file that was left out. */
  file: File;
  /** Why it was left out. */
  reason: FileUploadRejectionReason;
}

/** Units `Intl.NumberFormat` can name, from small to large. */
const SIZE_UNITS: readonly string[] = ['byte', 'kilobyte', 'megabyte', 'gigabyte'];

/** Gives each instance its own ids for `aria-describedby`. */
let nextId = 0;

/**
 * A labelled file field: a drop zone the user can also click or activate with the keyboard to
 * browse, and the list of chosen files. The control named by `controlName` holds a `File[]`, or a
 * `File | null` when `multiple` is off. Files that break `accept`, `maxFileSize` or `maxFiles` are
 * not added; the field lists them with the reason and sets an error on the control.
 *
 * The field does no upload. Read the files from the control, or listen to `filesAdded`, and send
 * them yourself. Pass `progress` to show how far each upload is.
 */
@Component({
  selector: 'framework-file-upload',
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.scss'],
  imports: [FormInputGroupComponent, TranslatePipe],
})
export class FileUploadComponent extends BaseComponent implements OnInit {
  //#region ViewChilds, Inputs, Outputs
  /**
   * File types the field takes, in the format of the native `accept` attribute: extensions and
   * MIME types separated by commas, for example `.pdf,image/*`. Empty takes any file.
   */
  public readonly accept: InputSignal<string> = input('');
  /** Name of the control in the surrounding form group that holds the chosen files. Required. */
  public readonly controlName: InputSignal<string> = input.required<string>();
  /** Text of the label, as a translation key. Defaults to empty. */
  public readonly label: InputSignal<string> = input('');
  /** Largest size of one file, in bytes. No limit by default. */
  public readonly maxFileSize: InputSignal<number | undefined> = input<number>();
  /** Most files the field holds when `multiple` is on. No limit by default. */
  public readonly maxFiles: InputSignal<number | undefined> = input<number>();
  /**
   * Lets the user choose several files. The control then holds a `File[]`; otherwise it holds one
   * `File` or `null`, and a new file replaces the old one. Defaults to `false`.
   */
  public readonly multiple: InputSignal<boolean> = input(false);
  /** Hint shown in small italics under the field, as a translation key. Defaults to empty. */
  public readonly notes: InputSignal<string> = input('');
  /**
   * Upload progress per file, keyed by file name, from 0 to 100. A file with an entry shows a
   * progress bar. The field does no upload itself; you fill this in while you upload.
   */
  public readonly progress: InputSignal<Record<string, number> | undefined> = input<Record<string, number>>();
  /**
   * Messages per validation error key, as translation keys, for example
   * `{ required: 'Validation-Required', fileSize: 'Validation-FileTooLarge' }`. The field sets
   * `fileSize`, `fileType` and `maxFiles` when it leaves a file out.
   */
  public readonly validations: InputSignal<{ [id: string]: string }> = input<{ [id: string]: string }>({});

  /** Emits the files the user just added, after they pass the limits. A good place to start uploads. */
  public readonly filesAdded: OutputEmitterRef<File[]> = output<File[]>();
  /** Emits a file the user removed from the list. */
  public readonly fileRemoved: OutputEmitterRef<File> = output<File>();
  /** Emits the files left out of the last choice, with the reason for each. */
  public readonly filesRejected: OutputEmitterRef<FileUploadRejection[]> = output<FileUploadRejection[]>();
  //#endregion

  //#region Variables
  protected readonly formGroupDirective: FormGroupDirective = inject(FormGroupDirective);
  protected readonly formGroupName: FormGroupName | null = inject(FormGroupName, { optional: true });
  protected readonly formService: FormService = inject(FormService);
  protected readonly hintId: string = `framework-file-upload-hint-${nextId++}`;
  protected readonly isDragOver: WritableSignal<boolean> = signal(false);
  protected readonly rejections: WritableSignal<FileUploadRejection[]> = signal([]);

  /** The app language's locale, such as `pt-BR`, for formatting sizes. */
  private readonly locale: Signal<string> = inject(LocaleService).locale;

  /**
   * Bumped on every event the form emits. A FormGroup is not a signal, so without it the field
   * would keep its first face and its first file list. See `lib-form-input` for the same pattern.
   */
  private readonly formChanged: WritableSignal<number> = signal(0);
  //#endregion

  //#region Properties
  /** The chosen files, as a list whether or not `multiple` is on. */
  /** `accept` as the limits line shows it: `image/*, .pdf` rather than `image/*,.pdf`. */
  protected readonly acceptText: Signal<string> = computed(() =>
    this.accept()
      .split(',')
      .map((token: string) => token.trim())
      .filter(Boolean)
      .join(', '),
  );

  protected readonly files: Signal<File[]> = computed(() => {
    this.formChanged();
    const value: unknown = this.formControl?.value;
    if (Array.isArray(value)) {
      return <File[]>value;
    }
    return value ? [<File>value] : [];
  });

  /** Whether the field shows the drop zone rather than a read-only list. */
  protected readonly isEditable: Signal<boolean> = computed(() => {
    this.formChanged();
    const isFormEnabled: boolean = this.formGroupDirective.form?.enabled ?? false;
    const isEditMode: boolean = this.formService.isEditMode;
    return isFormEnabled || isEditMode;
  });

  protected readonly isInvalid: Signal<boolean> = computed(() => {
    this.formChanged();
    return !!this.formControl?.invalid && !!this.formControl?.touched;
  });

  /** The most files the field holds, or `undefined` for no limit. */
  protected readonly fileLimit: Signal<number | undefined> = computed(() => (this.multiple() ? this.maxFiles() : 1));

  protected get formControl(): FormControl | null {
    return this.controlName() ? <FormControl>this.formGroup?.get(this.controlName()) : null;
  }

  private get formGroup(): FormGroup | undefined {
    let formGroup: FormGroup | undefined = this.formGroupDirective.form;
    for (const group of this.formGroupName?.path ?? []) {
      formGroup = <FormGroup | undefined>formGroup?.get(group);
    }
    return formGroup;
  }
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();
  }

  public ngOnInit(): void {
    this.formGroupDirective.form?.events
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.formChanged.update((count: number) => count + 1));

    // A value written from outside, such as a form reset, makes the last rejection list stale.
    this.formControl?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => this.rejections.set([]));
  }
  //#endregion

  //#region Event handlers
  protected onDragLeave(event: DragEvent): void {
    const zone: HTMLElement = <HTMLElement>event.currentTarget;
    const target: Node | null = <Node | null>event.relatedTarget;
    if (!target || !zone.contains(target)) {
      this.isDragOver.set(false);
    }
  }

  protected onDragOver(event: DragEvent): void {
    // Without this the browser opens the file instead of dropping it here.
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
    this.isDragOver.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);
    this.addFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  protected onInputChange(event: Event): void {
    const fileInput: HTMLInputElement = <HTMLInputElement>event.target;
    this.addFiles(Array.from(fileInput.files ?? []));
    // Cleared so that choosing the same file again still fires `change`.
    fileInput.value = '';
  }

  protected onKeyDown(event: Event, fileInput: HTMLInputElement): void {
    event.preventDefault();
    fileInput.click();
  }

  protected onRemoveClick(file: File): void {
    const control: FormControl | null = this.formControl;
    if (!control) {
      return;
    }

    const remaining: File[] = this.files().filter((entry: File) => entry !== file);
    control.setValue(this.multiple() ? remaining : null);
    control.markAsDirty();
    control.markAsTouched();
    this.fileRemoved.emit(file);
  }
  //#endregion

  //#region Public methods
  /**
   * Adds files as if the user had chosen them. Files that break the limits are left out, listed
   * with their reason and set as errors on the control.
   */
  public addFiles(candidates: File[]): void {
    const control: FormControl | null = this.formControl;
    if (!control || !this.isEditable() || candidates.length === 0) {
      return;
    }

    const current: File[] = this.multiple() ? this.files() : [];
    const limit: number | undefined = this.fileLimit();
    const maxFileSize: number | undefined = this.maxFileSize();
    const accepted: File[] = [];
    const rejected: FileUploadRejection[] = [];

    for (const file of candidates) {
      if (!this.matchesAccept(file)) {
        rejected.push({ file, reason: 'fileType' });
      } else if (maxFileSize !== undefined && file.size > maxFileSize) {
        rejected.push({ file, reason: 'fileSize' });
      } else if ([...current, ...accepted].some((entry: File) => this.isSameFile(entry, file))) {
        // Already in the list: adding it twice would upload it twice.
        continue;
      } else if (limit !== undefined && current.length + accepted.length >= limit) {
        rejected.push({ file, reason: 'maxFiles' });
      } else {
        accepted.push(file);
      }
    }

    if (accepted.length > 0) {
      control.setValue(this.multiple() ? [...current, ...accepted] : accepted[0]);
      control.markAsDirty();
    }
    control.markAsTouched();

    // Set after the value: a value change clears the list, and runs the validators, which would
    // drop the errors below.
    this.rejections.set(rejected);
    if (rejected.length > 0) {
      control.setErrors({ ...(control.errors ?? {}), ...this.buildErrors(rejected) });
      this.filesRejected.emit(rejected);
    }

    if (accepted.length > 0) {
      this.filesAdded.emit(accepted);
    }
  }
  //#endregion

  //#region Private methods
  /** Formats a size in bytes in the app's language, for example `1.5 MB` or `1,5 MB`. */
  protected formatSize(bytes: number): string {
    let value: number = bytes;
    let unit = 0;
    while (value >= 1024 && unit < SIZE_UNITS.length - 1) {
      value /= 1024;
      unit++;
    }

    const options: Intl.NumberFormatOptions = {
      maximumFractionDigits: unit === 0 ? 0 : 1,
      style: 'unit',
      unit: SIZE_UNITS[unit],
      unitDisplay: 'short',
    };

    try {
      return new Intl.NumberFormat(this.locale(), options).format(value);
    } catch {
      // A malformed locale tag throws; the runtime's own locale still gives a readable size.
      return new Intl.NumberFormat(undefined, options).format(value);
    }
  }

  /** The file's upload progress, held between 0 and 100, or `undefined` when there is none. */
  protected progressOf(file: File): number | undefined {
    const value: number | undefined = this.progress()?.[file.name];
    if (value === undefined || value === null || Number.isNaN(value)) {
      return undefined;
    }
    return Math.min(100, Math.max(0, value));
  }

  protected rejectionKey(reason: FileUploadRejectionReason): string {
    switch (reason) {
      case 'fileSize':
        return 'FileUpload-Rejected-FileSize';
      case 'fileType':
        return 'FileUpload-Rejected-FileType';
      default:
        return 'FileUpload-Rejected-MaxFiles';
    }
  }

  private buildErrors(rejected: FileUploadRejection[]): ValidationErrors {
    const errors: ValidationErrors = {};
    const namesFor = (reason: FileUploadRejectionReason): string[] =>
      rejected.filter((entry: FileUploadRejection) => entry.reason === reason).map((entry) => entry.file.name);

    const tooLarge: string[] = namesFor('fileSize');
    if (tooLarge.length > 0) {
      errors['fileSize'] = { files: tooLarge, maxFileSize: this.maxFileSize() };
    }
    const wrongType: string[] = namesFor('fileType');
    if (wrongType.length > 0) {
      errors['fileType'] = { accept: this.accept(), files: wrongType };
    }
    const overLimit: string[] = namesFor('maxFiles');
    if (overLimit.length > 0) {
      errors['maxFiles'] = { files: overLimit, maxFiles: this.fileLimit() };
    }
    return errors;
  }

  private isSameFile(a: File, b: File): boolean {
    return a === b || (a.name === b.name && a.size === b.size && a.lastModified === b.lastModified);
  }

  /** Applies `accept` the way the native picker does: extensions, exact MIME types and `type/*`. */
  private matchesAccept(file: File): boolean {
    const tokens: string[] = this.accept()
      .split(',')
      .map((token: string) => token.trim().toLowerCase())
      .filter((token: string) => token.length > 0);
    if (tokens.length === 0) {
      return true;
    }

    const name: string = file.name.toLowerCase();
    const type: string = (file.type ?? '').toLowerCase();
    return tokens.some((token: string) => {
      if (token.startsWith('.')) {
        return name.endsWith(token);
      }
      if (token.endsWith('/*')) {
        return type.startsWith(token.slice(0, -1));
      }
      return type === token;
    });
  }
  //#endregion
}
