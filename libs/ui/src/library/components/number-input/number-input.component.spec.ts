import { Component, inject, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { FormService } from '../../services/form.service';
import { NumberInputComponent } from './number-input.component';

@Component({
  imports: [NumberInputComponent, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <lib-number-input
        ariaLabel="Amount"
        formControlName="amount"
        [currency]="currency()"
        [decimals]="decimals()"
        [max]="max()"
        [min]="min()"
        [step]="step()"
        [suffix]="suffix()"
      ></lib-number-input>
    </form>
  `,
})
class HostComponent {
  public readonly form: FormGroup = new FormGroup({ amount: new FormControl<number | null>(null) });
  public readonly currency: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  public readonly decimals: WritableSignal<number | undefined> = signal<number | undefined>(undefined);
  public readonly min: WritableSignal<number | null> = signal<number | null>(null);
  public readonly max: WritableSignal<number | null> = signal<number | null>(null);
  public readonly step: WritableSignal<number> = signal(1);
  public readonly suffix: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
}

describe(NumberInputComponent.name, () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let translate: TranslateService;

  function control(): FormControl<number | null> {
    return host.form.get('amount') as FormControl<number | null>;
  }

  function field(): HTMLInputElement {
    return fixture.nativeElement.querySelector('.number-field');
  }

  function affix(side: 'prefix' | 'suffix'): string | undefined {
    return fixture.nativeElement.querySelector(`.affix.${side}`)?.textContent?.trim();
  }

  async function focus(): Promise<void> {
    field().dispatchEvent(new Event('focus'));
    await fixture.whenStable();
  }

  async function blur(): Promise<void> {
    field().dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function typeText(text: string): Promise<void> {
    field().value = text;
    field().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function keydown(key: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> {
    const event: KeyboardEvent = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    field().dispatchEvent(event);
    await fixture.whenStable();
    return event;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [HostComponent], providers: [provideTranslateService()] });
    translate = TestBed.inject(TranslateService);
    translate.setTranslation('pt', { locale: 'pt-BR' });
    translate.setTranslation('en', { locale: 'en-US' });
    translate.use('pt');

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shows the value with the language separators, without grouping while focused', async () => {
    control().setValue(1234.5);
    await fixture.whenStable();
    expect(field().value).toBe('1.234,5');
    expect(field().getAttribute('aria-label')).toBe('Amount');
    expect(field().getAttribute('inputmode')).toBe('decimal');

    await focus();
    expect(field().value).toBe('1234,5');

    await blur();
    expect(field().value).toBe('1.234,5');
  });

  it('keeps the whole text selected when focus removes the grouping', async () => {
    host.currency.set('BRL');
    control().setValue(1180);
    await fixture.whenStable();
    expect(field().value).toBe('1.180,00');

    // Tab selects the text before the field reports the focus.
    field().setSelectionRange(0, field().value.length);
    await focus();

    expect(field().value).toBe('1180');
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 4]);
  });

  it('keeps the caret between the same digits when focus removes the grouping', async () => {
    control().setValue(1234567.5);
    await fixture.whenStable();
    expect(field().value).toBe('1.234.567,5');

    field().setSelectionRange(4, 4);
    await focus();

    expect(field().value).toBe('1234567,5');
    expect([field().selectionStart, field().selectionEnd]).toEqual([3, 3]);
  });

  it('follows a language change', async () => {
    control().setValue(1234.5);
    translate.use('en');
    await fixture.whenStable();

    expect(field().value).toBe('1,234.5');
  });

  it('sets the value as the user types', async () => {
    await focus();
    await typeText('1234,56');

    expect(control().value).toBe(1234.56);
    expect(field().value).toBe('1234,56');

    await blur();
    expect(field().value).toBe('1.234,56');
    expect(control().touched).toBe(true);
  });

  it('accepts grouping separators in typed text', async () => {
    await typeText('1.234,5');

    expect(control().value).toBe(1234.5);
  });

  it('reports numberInvalid and a null value for text that is not a number, and keeps the text', async () => {
    control().setValue(10);
    await focus();
    await typeText('abc');

    expect(control().value).toBeNull();
    expect(control().errors).toEqual({ numberInvalid: true });
    expect(field().getAttribute('aria-invalid')).toBe('true');

    await blur();
    expect(field().value).toBe('abc');
    expect(control().errors).toEqual({ numberInvalid: true });

    await focus();
    expect(field().value).toBe('abc');

    await typeText('12');
    expect(control().value).toBe(12);
    expect(control().errors).toBeNull();
  });

  it('does not read "1.5" as 15 in Portuguese', async () => {
    await typeText('1.5');

    expect(control().value).toBeNull();
    expect(control().errors).toEqual({ numberInvalid: true });
  });

  it('clears the value when the text is erased', async () => {
    control().setValue(10);
    await typeText('');

    expect(control().value).toBeNull();
    expect(control().errors).toBeNull();
  });

  it('rounds to decimals when the field loses focus', async () => {
    host.decimals.set(2);
    await fixture.whenStable();

    await focus();
    await typeText('3,14159');
    expect(control().value).toBe(3.14159);

    await blur();
    expect(control().value).toBe(3.14);
    expect(field().value).toBe('3,14');
  });

  it('rounds 1.005 to 1.01 at two decimals, despite binary floating point', async () => {
    host.decimals.set(2);
    await fixture.whenStable();

    await focus();
    await typeText('1,005');
    await blur();

    expect(control().value).toBe(1.01);
  });

  it('does not round a value the form set when the user only tabs through', async () => {
    host.decimals.set(2);
    control().setValue(0.12345);
    await fixture.whenStable();
    expect(field().value).toBe('0,12');

    await focus();
    await blur();

    expect(control().value).toBe(0.12345);
    expect(control().dirty).toBe(false);
    expect(field().value).toBe('0,12');
  });

  it('shows the currency symbol and its decimals', async () => {
    host.currency.set('BRL');
    control().setValue(1234.5);
    await fixture.whenStable();

    expect(affix('prefix')).toBe('R$');
    expect(affix('suffix')).toBeUndefined();
    expect(field().value).toBe('1.234,50');
    expect(control().value).toBe(1234.5);
  });

  it('shows a suffix', async () => {
    host.suffix.set('%');
    await fixture.whenStable();

    expect(affix('suffix')).toBe('%');
  });

  it('adds and subtracts step with the arrow keys, within min and max', async () => {
    host.step.set(5);
    host.max.set(12);
    host.min.set(0);
    control().setValue(4);
    await fixture.whenStable();

    const event: KeyboardEvent = await keydown('ArrowUp');
    expect(event.defaultPrevented).toBe(true);
    expect(control().value).toBe(9);

    await keydown('ArrowUp');
    expect(control().value).toBe(12);

    await keydown('ArrowDown');
    await keydown('ArrowDown');
    await keydown('ArrowDown');
    expect(control().value).toBe(0);
  });

  it('types the language decimal separator from the keypad decimal key', async () => {
    await focus();
    await typeText('12');
    field().setSelectionRange(2, 2);

    const event: KeyboardEvent = await keydown('.', { code: 'NumpadDecimal' });

    expect(event.defaultPrevented).toBe(true);
    expect(field().value).toBe('12,');
  });

  it('reports min and max with the shape of the Angular validators', async () => {
    host.min.set(1);
    host.max.set(10);
    await fixture.whenStable();

    await typeText('0');
    expect(control().errors).toEqual({ min: { min: 1, actual: 0 } });

    await typeText('11');
    expect(control().errors).toEqual({ max: { max: 10, actual: 11 } });

    await typeText('5');
    expect(control().errors).toBeNull();
  });

  it('validates again when max changes', async () => {
    control().setValue(50);
    await fixture.whenStable();
    expect(control().errors).toBeNull();

    host.max.set(10);
    await fixture.whenStable();

    expect(control().errors).toEqual({ max: { max: 10, actual: 50 } });
  });

  it('is disabled with its control', async () => {
    control().disable();
    await fixture.whenStable();

    expect(field().disabled).toBe(true);
  });
});

@Component({
  imports: [NumberInputComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form">
      <lib-number-input formControlName="bound" currency="USD"></lib-number-input>
    </form>
    <lib-number-input [formControl]="own"></lib-number-input>
  `,
})
class ViewModeHostComponent {
  public readonly form: FormGroup = new FormGroup({ bound: new FormControl(1234.5) });
  public readonly own: FormControl = new FormControl({ disabled: true, value: 1234.5 });
  public readonly formService: FormService = inject(FormService);

  constructor() {
    this.formService.initializeForm(this.form);
  }
}

describe(`${NumberInputComponent.name} in a form view`, () => {
  let fixture: ComponentFixture<ViewModeHostComponent>;

  function parts(): { input: HTMLInputElement | null; text: string | undefined }[] {
    const fields: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('lib-number-input'));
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
    expect(parts()[0]).toEqual({ input: null, text: '$1,234.50' });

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
