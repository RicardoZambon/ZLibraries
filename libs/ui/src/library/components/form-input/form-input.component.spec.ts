import { Component, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { FormService } from '../../services';
import { FormInputComponent } from './form-input.component';

@Component({
  imports: [FormInputComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form">
      <lib-form-input class="due" controlName="due" type="date"></lib-form-input>
      <lib-form-input class="starts" controlName="starts" type="datetime-local"></lib-form-input>
      <lib-form-input class="amount" controlName="amount" type="number" [format]="numberFormat()"></lib-form-input>
      <lib-form-input class="fixed-date" type="date" [fixedValue]="'2026-12-05'"></lib-form-input>
      <lib-form-input class="fixed-number" type="number" [fixedValue]="1234.5"></lib-form-input>
      <lib-form-input class="patterned" controlName="due" format="yyyy-MM-dd" type="date"></lib-form-input>
    </form>
  `,
})
class HostComponent {
  public readonly form: FormGroup = new FormGroup({
    due: new FormControl<string | null>('2026-12-05'),
    starts: new FormControl<string | null>('2026-12-05T14:30'),
    amount: new FormControl<number | null>(1234.5),
  });
  public readonly numberFormat: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
}

describe(FormInputComponent.name, () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let translate: TranslateService;

  function field(name: string): HTMLElement {
    return fixture.nativeElement.querySelector(`lib-form-input.${name}`);
  }

  function shown(name: string): string | undefined {
    return field(name).querySelector('.value')?.textContent?.trim();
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

  describe('in edit mode', () => {
    it('renders lib-date-input for date and datetime-local fields', () => {
      const due: HTMLElement = field('due');
      expect(due.querySelector('lib-date-input')).not.toBeNull();
      expect(due.querySelector<HTMLInputElement>('.date-field')?.value).toBe('05/12/2026');
      expect(due.querySelector('.time-field')).toBeNull();

      const starts: HTMLElement = field('starts');
      expect(starts.querySelector<HTMLInputElement>('.date-field')?.value).toBe('05/12/2026');
      expect(starts.querySelector<HTMLInputElement>('.time-field')?.value).toBe('14:30');
    });

    it('keeps the native value shape when the user types a date', async () => {
      const input: HTMLInputElement = field('due').querySelector('.date-field')!;
      input.value = '24/12/2026';
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();

      expect(host.form.get('due')?.value).toBe('2026-12-24');
    });

    it('renders lib-number-input for number fields', () => {
      const amount: HTMLElement = field('amount');

      expect(amount.querySelector('lib-number-input')).not.toBeNull();
      expect(amount.querySelector<HTMLInputElement>('.number-field')?.value).toBe('1.234,5');
    });

    it('shows a fixed date or number as read-only text in the application language', () => {
      const fixedDate: HTMLInputElement = field('fixed-date').querySelector('input')!;
      expect(fixedDate.value).toBe('05/12/2026');
      expect(fixedDate.readOnly).toBe(true);

      expect(field('fixed-number').querySelector('input')?.value).toBe('1.234,5');
    });
  });

  describe('in read-only mode', () => {
    beforeEach(async () => {
      host.form.disable();
      await fixture.whenStable();
    });

    it('shows dates and numbers in the application language', () => {
      expect(field('due').querySelector('lib-date-input')).toBeNull();
      expect(shown('due')).toBe('05/12/2026');
      expect(shown('starts')).toBe('05/12/2026 14:30');
      expect(field('amount').querySelector('lib-number-input')).toBeNull();
      expect(shown('amount')).toBe('1.234,5');
    });

    it('follows a language change', async () => {
      translate.use('en');
      await fixture.whenStable();

      expect(shown('due')).toBe('12/05/2026');
      expect(shown('starts')).toMatch(/^12\/05\/2026 02:30\sPM$/);
      expect(shown('amount')).toBe('1,234.5');
    });

    it('still applies an explicit format', async () => {
      host.numberFormat.set('1.2-2');
      await fixture.whenStable();

      expect(shown('patterned')).toBe('2026-12-05');
      expect(shown('amount')).toBe('1.234,50');
    });
  });
});
