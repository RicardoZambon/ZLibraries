import { Component, inject, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { FormService } from '@zambon-dev/ui/library';
import { FileUploadComponent } from './file-upload.component';

/** How the host's form starts: enabled for editing, or in view mode through the form service. */
let initialState: 'edit' | 'view' = 'edit';

@Component({
  imports: [FileUploadComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form">
      <framework-file-upload
        controlName="files"
        label="Attachments"
        [accept]="accept()"
        [maxFiles]="maxFiles()"
        [maxFileSize]="maxFileSize()"
        [multiple]="multiple()"
        [progress]="progress()"
        [validations]="{ required: 'Attach a file' }"
      ></framework-file-upload>
    </form>
  `,
})
class FileUploadHostComponent {
  public readonly accept: WritableSignal<string> = signal('');
  public readonly form: FormGroup = new FormGroup({ files: new FormControl<File[] | File | null>(null) });
  public readonly formService: FormService = inject(FormService);
  public readonly maxFiles: WritableSignal<number | undefined> = signal(undefined);
  public readonly maxFileSize: WritableSignal<number | undefined> = signal(undefined);
  public readonly multiple: WritableSignal<boolean> = signal(false);
  public readonly progress: WritableSignal<Record<string, number> | undefined> = signal(undefined);

  constructor() {
    if (initialState === 'view') {
      this.formService.initializeForm(this.form);
    }
  }
}

describe(FileUploadComponent.name, () => {
  let fixture: ComponentFixture<FileUploadHostComponent>;
  let host: FileUploadHostComponent;
  let element: HTMLElement;

  function file(name: string, bytes = 3, type = 'application/pdf'): File {
    return new File(['x'.repeat(bytes)], name, { type });
  }

  async function render(
    state: typeof initialState = 'edit',
    setup?: (host: FileUploadHostComponent) => void,
  ): Promise<void> {
    initialState = state;
    fixture = TestBed.createComponent(FileUploadHostComponent);
    host = fixture.componentInstance;
    setup?.(host);
    await fixture.whenStable();
    element = fixture.nativeElement;
  }

  function control(): FormControl {
    return <FormControl>host.form.get('files');
  }

  function dropZone(): HTMLElement | null {
    return element.querySelector<HTMLElement>('.drop-zone');
  }

  function nativeInput(): HTMLInputElement {
    return element.querySelector<HTMLInputElement>('input[type="file"]')!;
  }

  function names(): string[] {
    return Array.from(element.querySelectorAll('.file .name')).map((node: Element) => node.textContent!.trim());
  }

  function rejections(): string[] {
    return Array.from(element.querySelectorAll('.rejections li')).map((node: Element) => node.textContent!.trim());
  }

  async function choose(...files: File[]): Promise<void> {
    const input: HTMLInputElement = nativeInput();
    Object.defineProperty(input, 'files', { configurable: true, value: files });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function drop(...files: File[]): Promise<void> {
    const event: Event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { files } });
    dropZone()!.dispatchEvent(event);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FileUploadHostComponent],
      providers: [provideTranslateService()],
    });

    const translate: TranslateService = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      'FileUpload-Rejected-FileSize': '{{ name }} is larger than {{ size }}.',
      'FileUpload-Rejected-FileType': '{{ name }} is not accepted.',
      'FileUpload-Rejected-MaxFiles': '{{ name }} is over the limit.',
      'FileUpload-Remove': 'Remove {{ name }}',
      locale: 'en-US',
    });
    translate.setTranslation('pt', { locale: 'pt-BR' });
    translate.use('en');
  });

  describe('a single file', () => {
    it('adds a file chosen in the picker as the control value', async () => {
      await render();
      const report: File = file('report.pdf');

      await choose(report);

      expect(control().value).toBe(report);
      expect(names()).toEqual(['report.pdf']);
    });

    it('opens the picker from browse(), and not while the field is read-only', async () => {
      const click: jest.SpyInstance = jest
        .spyOn(HTMLInputElement.prototype, 'click')
        .mockImplementation(() => undefined);
      const field = (): FileUploadComponent =>
        fixture.debugElement.query(By.directive(FileUploadComponent)).componentInstance;

      await render();
      field().browse();
      expect(click).toHaveBeenCalledTimes(1);

      await render('view');
      field().browse();
      expect(click).toHaveBeenCalledTimes(1);
      click.mockRestore();
    });

    it('replaces the file when another is chosen', async () => {
      await render();

      await choose(file('first.pdf'));
      await choose(file('second.pdf'));

      expect((<File>control().value).name).toBe('second.pdf');
      expect(names()).toEqual(['second.pdf']);
    });

    it('keeps only the first of several dropped files and says why the rest were left out', async () => {
      await render();

      await drop(file('a.pdf'), file('b.pdf'));

      expect((<File>control().value).name).toBe('a.pdf');
      expect(control().errors).toBeNull();
      expect(rejections()).toEqual(['b.pdf is over the limit.']);
    });

    it('sets the control back to null when the file is removed', async () => {
      await render();
      await choose(file('report.pdf'));

      element.querySelector<HTMLButtonElement>('button.remove')!.click();
      await fixture.whenStable();

      expect(control().value).toBeNull();
      expect(names()).toEqual([]);
    });
  });

  describe('several files', () => {
    it('adds dropped files to the list, after the ones already there', async () => {
      await render('edit', (h: FileUploadHostComponent) => h.multiple.set(true));

      await choose(file('a.pdf'));
      await drop(file('b.pdf'), file('c.pdf'));

      expect((<File[]>control().value).map((entry: File) => entry.name)).toEqual(['a.pdf', 'b.pdf', 'c.pdf']);
      expect(names()).toEqual(['a.pdf', 'b.pdf', 'c.pdf']);
    });

    it('does not add the same file twice', async () => {
      await render('edit', (h: FileUploadHostComponent) => h.multiple.set(true));
      const report: File = file('report.pdf');

      await choose(report);
      await choose(report);

      expect(names()).toEqual(['report.pdf']);
    });

    it('leaves out files past maxFiles and sets the maxFiles error', async () => {
      await render('edit', (h: FileUploadHostComponent) => {
        h.multiple.set(true);
        h.maxFiles.set(2);
      });

      await drop(file('a.pdf'), file('b.pdf'), file('c.pdf'));

      expect(names()).toEqual(['a.pdf', 'b.pdf']);
      expect(control().errors).toBeNull();
      expect(rejections()).toEqual(['c.pdf is over the limit.']);
    });

    it('removes only the file whose button was pressed, and names the button after it', async () => {
      await render('edit', (h: FileUploadHostComponent) => h.multiple.set(true));
      await choose(file('a.pdf'), file('b.pdf'));

      const remove: HTMLButtonElement = element.querySelectorAll<HTMLButtonElement>('button.remove')[0];
      expect(remove.getAttribute('aria-label')).toBe('Remove a.pdf');
      remove.click();
      await fixture.whenStable();

      expect((<File[]>control().value).map((entry: File) => entry.name)).toEqual(['b.pdf']);
      expect(names()).toEqual(['b.pdf']);
    });
  });

  describe('limits', () => {
    it('leaves out a file of the wrong type and lists it, without an error on the control', async () => {
      await render('edit', (h: FileUploadHostComponent) => {
        h.multiple.set(true);
        h.accept.set('.pdf,image/*');
      });

      await choose(file('photo.png', 3, 'image/png'), file('notes.txt', 3, 'text/plain'), file('a.pdf'));

      expect(names()).toEqual(['photo.png', 'a.pdf']);
      expect(control().errors).toBeNull();
      expect(rejections()).toEqual(['notes.txt is not accepted.']);
      expect(element.querySelector('[role="status"] > ul.rejections')).not.toBeNull();
    });

    it('leaves out a file larger than maxFileSize, which keeps an optional empty field valid', async () => {
      await render('edit', (h: FileUploadHostComponent) => h.maxFileSize.set(1024));

      await choose(file('big.pdf', 2048));

      expect(control().value).toBeNull();
      expect(control().valid).toBe(true);
      expect(rejections()).toEqual(['big.pdf is larger than 1 kB.']);
    });

    it('clears the rejection list on the next accepted choice', async () => {
      await render('edit', (h: FileUploadHostComponent) => h.maxFileSize.set(1024));
      await choose(file('big.pdf', 2048));

      await choose(file('small.pdf', 10));

      expect(control().errors).toBeNull();
      expect(rejections()).toEqual([]);
      expect(names()).toEqual(['small.pdf']);
    });
  });

  describe('read-only face', () => {
    it('lists the file names without a drop zone or remove buttons', async () => {
      await render('view', (h: FileUploadHostComponent) => {
        h.multiple.set(true);
        h.form.get('files')!.setValue([file('a.pdf'), file('b.pdf')]);
      });

      expect(dropZone()).toBeNull();
      expect(element.querySelector('input[type="file"]')).toBeNull();
      expect(element.querySelector('button.remove')).toBeNull();
      expect(names()).toEqual(['a.pdf', 'b.pdf']);
    });

    it('turns into the drop zone when the form enters edit mode', async () => {
      await render('view');

      host.formService.beginEdit();
      await fixture.whenStable();

      expect(dropZone()).not.toBeNull();
    });
  });

  describe('keyboard and drag', () => {
    it.each(['Enter', ' '])('opens the native picker on %p', async (key: string) => {
      await render();
      const click: jest.SpyInstance = jest.spyOn(nativeInput(), 'click').mockImplementation(() => undefined);

      const event: KeyboardEvent = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key });
      dropZone()!.dispatchEvent(event);

      expect(click).toHaveBeenCalledTimes(1);
      expect(event.defaultPrevented).toBe(true);
    });

    it('is a focusable button', async () => {
      await render();

      expect(dropZone()!.getAttribute('role')).toBe('button');
      expect(dropZone()!.getAttribute('tabindex')).toBe('0');
    });

    it('shows the drag-over state while files are dragged over it', async () => {
      await render();

      const over: Event = new Event('dragover', { bubbles: true, cancelable: true });
      dropZone()!.dispatchEvent(over);
      await fixture.whenStable();

      expect(over.defaultPrevented).toBe(true);
      expect(dropZone()!.classList).toContain('drag-over');

      dropZone()!.dispatchEvent(new Event('dragleave', { bubbles: true }));
      await fixture.whenStable();

      expect(dropZone()!.classList).not.toContain('drag-over');
    });
  });

  describe('progress and sizes', () => {
    it('shows a progress bar for each file with an entry', async () => {
      await render('edit', (h: FileUploadHostComponent) => h.multiple.set(true));
      await choose(file('a.pdf'), file('b.pdf'));

      host.progress.set({ 'a.pdf': 40 });
      await fixture.whenStable();

      const bars: NodeListOf<HTMLElement> = element.querySelectorAll<HTMLElement>('[role="progressbar"]');
      expect(bars).toHaveLength(1);
      expect(bars[0].getAttribute('aria-valuenow')).toBe('40');
      expect(bars[0].querySelector<HTMLElement>('.bar')!.style.width).toBe('40%');
    });

    it('formats sizes in the language of the app', async () => {
      await render();
      await choose(file('a.pdf', 1536));
      expect(element.querySelector('.file .size')?.textContent?.trim()).toBe('1.5 kB');

      TestBed.inject(TranslateService).use('pt');
      await fixture.whenStable();

      expect(element.querySelector('.file .size')?.textContent?.trim()).toBe('1,5 kB');
    });
  });
});
