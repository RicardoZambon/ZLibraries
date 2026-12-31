import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, inject, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { FormService } from '../../services/form.service';
import { DateInputComponent, DateInputMode } from './date-input.component';

@Component({
  imports: [DateInputComponent, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <lib-date-input
        ariaLabel="Due date"
        formControlName="due"
        [max]="max()"
        [min]="min()"
        [mode]="mode()"
      ></lib-date-input>
    </form>
  `,
})
class HostComponent {
  public readonly form: FormGroup = new FormGroup({ due: new FormControl<string | null>(null) });
  public readonly mode: WritableSignal<DateInputMode> = signal<DateInputMode>('date');
  public readonly min: WritableSignal<string | null> = signal<string | null>(null);
  public readonly max: WritableSignal<string | null> = signal<string | null>(null);
}

describe(DateInputComponent.name, () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let translate: TranslateService;
  let overlay: HTMLElement;

  function control(): FormControl<string | null> {
    return host.form.get('due') as FormControl<string | null>;
  }

  function dateField(): HTMLInputElement {
    return fixture.nativeElement.querySelector('.date-field');
  }

  function timeField(): HTMLInputElement | null {
    return fixture.nativeElement.querySelector('.time-field');
  }

  async function type(field: HTMLInputElement, text: string): Promise<void> {
    field.dispatchEvent(new Event('focus'));
    field.value = text;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function keydown(field: HTMLElement, key: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> {
    const event: KeyboardEvent = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    field.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [HostComponent], providers: [provideTranslateService()] });
    translate = TestBed.inject(TranslateService);
    translate.setTranslation('pt', { locale: 'pt-BR' });
    translate.setTranslation('en', { locale: 'en-US' });
    translate.use('pt');
    overlay = TestBed.inject(OverlayContainer).getContainerElement();

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shows the form value in the application language', async () => {
    control().setValue('2026-12-05');
    await fixture.whenStable();

    expect(dateField().value).toBe('05/12/2026');
    expect(dateField().getAttribute('placeholder')).toBe('dia/mês/ano');
    expect(dateField().getAttribute('aria-label')).toBe('Due date');
  });

  it('accepts a Date as the value', async () => {
    control().setValue(new Date(2026, 11, 5) as unknown as string);
    await fixture.whenStable();

    expect(dateField().value).toBe('05/12/2026');
  });

  it('sets the value from typed text when the field loses focus', async () => {
    await type(dateField(), '24/12/2026');

    expect(control().value).toBe('2026-12-24');
    expect(control().valid).toBe(true);
    expect(control().touched).toBe(true);
    expect(dateField().value).toBe('24/12/2026');
  });

  it('commits the typed text on Enter', async () => {
    dateField().value = '241226';
    dateField().dispatchEvent(new Event('input'));
    await keydown(dateField(), 'Enter');

    expect(control().value).toBe('2026-12-24');
    expect(dateField().value).toBe('24/12/2026');
  });

  it('reports dateInvalid and a null value for text that is not a date, and keeps the text', async () => {
    control().setValue('2026-12-05');
    await fixture.whenStable();

    await type(dateField(), '31/02/2026');

    expect(control().value).toBeNull();
    expect(control().errors).toEqual({ dateInvalid: true });
    expect(dateField().value).toBe('31/02/2026');
    expect(dateField().getAttribute('aria-invalid')).toBe('true');

    await type(dateField(), '28/02/2026');

    expect(control().value).toBe('2026-02-28');
    expect(control().errors).toBeNull();
    expect(dateField().getAttribute('aria-invalid')).toBeNull();
  });

  it('clears the value when the text is erased', async () => {
    control().setValue('2026-12-05');
    await fixture.whenStable();

    await type(dateField(), '');

    expect(control().value).toBeNull();
    expect(control().errors).toBeNull();
  });

  it('reports dateMin and dateMax', async () => {
    host.min.set('2026-12-01');
    host.max.set('2026-12-31');
    await fixture.whenStable();

    await type(dateField(), '30/11/2026');
    expect(control().errors).toEqual({ dateMin: { min: '2026-12-01', actual: '2026-11-30' } });

    await type(dateField(), '01/01/2027');
    expect(control().errors).toEqual({ dateMax: { max: '2026-12-31', actual: '2027-01-01' } });

    await type(dateField(), '15/12/2026');
    expect(control().errors).toBeNull();
  });

  it('validates again when min changes', async () => {
    control().setValue('2026-12-10');
    await fixture.whenStable();
    expect(control().errors).toBeNull();

    host.min.set('2026-12-15');
    await fixture.whenStable();

    expect(control().errors).toEqual({ dateMin: { min: '2026-12-15', actual: '2026-12-10' } });

    host.min.set(null);
    await fixture.whenStable();

    expect(control().errors).toBeNull();
  });

  it('holds a date and a time in datetime mode', async () => {
    host.mode.set('datetime');
    control().setValue('2026-12-05T14:30');
    await fixture.whenStable();

    expect(dateField().value).toBe('05/12/2026');
    expect(timeField()?.value).toBe('14:30');

    await type(timeField()!, '9:15');
    expect(control().value).toBe('2026-12-05T09:15');

    await type(dateField(), '06/12/2026');
    expect(control().value).toBe('2026-12-06T09:15');

    await type(timeField()!, '25:00');
    expect(control().value).toBeNull();
    expect(control().errors).toEqual({ dateInvalid: true });
  });

  it('saves a typed date when the calendar button is clicked, then the calendar closed outside', async () => {
    control().setValue('2026-12-05');
    await fixture.whenStable();
    const toggle: HTMLButtonElement = fixture.nativeElement.querySelector('.calendar-toggle');

    // Type, then click the button: focus moves inside the field, so no blur reads the text.
    dateField().dispatchEvent(new FocusEvent('focus'));
    dateField().value = '24/12/2026';
    dateField().dispatchEvent(new Event('input'));
    dateField().dispatchEvent(new FocusEvent('blur', { relatedTarget: toggle }));
    toggle.click();
    await fixture.whenStable();

    expect(control().value).toBe('2026-12-24');
    const selected: HTMLElement | null = overlay.querySelector('.calendar-day.is-selected');
    expect(selected?.textContent?.trim()).toBe('24');

    overlay.querySelector<HTMLElement>('.cdk-overlay-backdrop')?.click();
    await fixture.whenStable();
    expect(control().value).toBe('2026-12-24');
  });

  it('reads the value when focus leaves the whole field, not the date box', async () => {
    host.mode.set('datetime');
    await fixture.whenStable();
    const time: HTMLInputElement = timeField()!;

    // From the date box to the time box: nothing is saved yet, and the time box stays empty.
    dateField().dispatchEvent(new FocusEvent('focus'));
    dateField().value = '05/12/2026';
    dateField().dispatchEvent(new Event('input'));
    dateField().dispatchEvent(new FocusEvent('blur', { relatedTarget: time }));
    time.dispatchEvent(new FocusEvent('focus', { relatedTarget: dateField() }));
    await fixture.whenStable();
    expect(control().value).toBeNull();
    expect(control().touched).toBe(false);
    expect(time.value).toBe('');

    // Out of the field: the date and the typed time are read together.
    time.value = '2:30 pm';
    time.dispatchEvent(new Event('input'));
    time.dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
    await fixture.whenStable();
    expect(control().value).toBe('2026-12-05T14:30');
    expect(control().touched).toBe(true);
  });

  it('is a combobox for its calendar', async () => {
    expect(dateField().getAttribute('role')).toBe('combobox');
    expect(dateField().getAttribute('aria-haspopup')).toBe('grid');
  });

  it('names the time field in the application language', async () => {
    host.mode.set('datetime');
    await fixture.whenStable();
    expect(timeField()?.getAttribute('aria-label')).toBe('Due date, hora');

    translate.use('en');
    await fixture.whenStable();
    expect(timeField()?.getAttribute('aria-label')).toBe('Due date, hour');
  });

  it('re-formats the text when the language changes', async () => {
    host.mode.set('datetime');
    control().setValue('2026-12-05T14:30');
    await fixture.whenStable();

    translate.use('en');
    await fixture.whenStable();

    expect(dateField().value).toBe('12/05/2026');
    expect(timeField()?.value).toMatch(/^02:30\sPM$/);

    await type(timeField()!, '3:45 pm');
    expect(control().value).toBe('2026-12-05T15:45');
  });

  it('opens the calendar with Alt+Down and sets the value from the picked day', async () => {
    control().setValue('2026-12-05');
    await fixture.whenStable();

    const event: KeyboardEvent = await keydown(dateField(), 'ArrowDown', { altKey: true });

    expect(event.defaultPrevented).toBe(true);
    expect(dateField().getAttribute('aria-expanded')).toBe('true');
    const calendar: HTMLElement | null = overlay.querySelector('lib-calendar');
    expect(calendar?.querySelector('.calendar-title')?.textContent?.trim()).toBe('dezembro de 2026');
    expect(dateField().getAttribute('aria-controls')).toBe(calendar?.id);

    const day: HTMLButtonElement | undefined = Array.from(
      overlay.querySelectorAll<HTMLButtonElement>('.calendar-day:not(.is-outside)'),
    ).find((button: HTMLButtonElement) => button.textContent?.trim() === '24');
    day!.click();
    await fixture.whenStable();

    expect(control().value).toBe('2026-12-24');
    expect(dateField().value).toBe('24/12/2026');
    expect(overlay.querySelector('lib-calendar')).toBeNull();
    expect(dateField().getAttribute('aria-expanded')).toBe('false');
  });

  it('closes the calendar on Escape without changing the value', async () => {
    control().setValue('2026-12-05');
    await keydown(dateField(), 'ArrowDown', { altKey: true });
    expect(overlay.querySelector('lib-calendar')).not.toBeNull();

    await keydown(overlay.querySelector<HTMLButtonElement>('.calendar-day[tabindex="0"]')!, 'Escape');

    expect(overlay.querySelector('lib-calendar')).toBeNull();
    expect(control().value).toBe('2026-12-05');
  });

  it('keeps the time when a day is picked in datetime mode', async () => {
    host.mode.set('datetime');
    control().setValue('2026-12-05T14:30');
    await fixture.whenStable();

    fixture.nativeElement.querySelector('.calendar-toggle').click();
    await fixture.whenStable();
    Array.from(overlay.querySelectorAll<HTMLButtonElement>('.calendar-day:not(.is-outside)'))
      .find((button: HTMLButtonElement) => button.textContent?.trim() === '10')!
      .click();
    await fixture.whenStable();

    expect(control().value).toBe('2026-12-10T14:30');
  });

  it('is disabled with its control and does not open the calendar', async () => {
    control().disable();
    await fixture.whenStable();

    expect(dateField().disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('.calendar-toggle').disabled).toBe(true);

    await keydown(dateField(), 'ArrowDown', { altKey: true });
    expect(overlay.querySelector('lib-calendar')).toBeNull();

    control().enable();
    await fixture.whenStable();

    expect(dateField().disabled).toBe(false);
  });
});

@Component({
  imports: [DateInputComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form">
      <lib-date-input formControlName="bound" mode="datetime"></lib-date-input>
    </form>
    <lib-date-input [formControl]="own"></lib-date-input>
  `,
})
class ViewModeHostComponent {
  public readonly form: FormGroup = new FormGroup({ bound: new FormControl('2026-12-05T14:30') });
  public readonly own: FormControl = new FormControl({ disabled: true, value: '2026-12-05T14:30' });
  public readonly formService: FormService = inject(FormService);

  constructor() {
    this.formService.initializeForm(this.form);
  }
}

describe(`${DateInputComponent.name} in a form view`, () => {
  let fixture: ComponentFixture<ViewModeHostComponent>;

  function parts(): { input: HTMLInputElement | null; text: string | undefined }[] {
    const fields: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('lib-date-input'));
    return fields.map((field: HTMLElement) => ({
      input: field.querySelector('input'),
      text: field.querySelector('.value')?.textContent?.trim(),
    }));
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [ViewModeHostComponent], providers: [provideTranslateService()] });
    fixture = TestBed.createComponent(ViewModeHostComponent);
    await fixture.whenStable();
  });

  it('shows the value as text until the form is edited, and again after a cancel', async () => {
    expect(parts()[0]).toEqual({ input: null, text: expect.stringMatching(/^12\/05\/2026 .*30/) });

    fixture.componentInstance.formService.beginEdit();
    await fixture.whenStable();
    expect(parts()[0].input?.disabled).toBe(false);
    expect(parts()[0].text).toBeUndefined();

    fixture.componentInstance.formService.cancelEdit();
    await fixture.whenStable();
    expect(parts()[0].input).toBeNull();
  });

  it('keeps a field while the form is enabled outside edit mode, even when that control is disabled', async () => {
    fixture.componentInstance.form.addControl('other', new FormControl(''));
    fixture.componentInstance.form.enable();
    fixture.componentInstance.form.get('bound')?.disable();
    await fixture.whenStable();

    expect(parts()[0].input?.disabled).toBe(true);
  });

  it('keeps a disabled field bound on its own', () => {
    expect(parts()[1].input?.disabled).toBe(true);
    expect(parts()[1].text).toBeUndefined();
  });
});
