import { Component, inject } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';
import { FormService } from '../../services';
import { FormInputComponent } from '../form-input/form-input.component';
import { FormInputGroupComponent } from './form-input-group.component';

const REQUIRED = 'Required.';

/** A form view in edit mode: the fields name their controls with `controlName`. */
@Component({
  imports: [FormInputGroupComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form">
      <lib-form-input-group
        class="name"
        controlName="name"
        inputId="name"
        label="Name"
        [validations]="{ required: REQUIRED }"
      ></lib-form-input-group>
      <lib-form-input-group
        class="quantity"
        controlName="quantity"
        label="Quantity"
        type="number"
        [validations]="{ required: REQUIRED }"
      ></lib-form-input-group>
      <lib-form-input-group class="unlisted" controlName="code" label="Code" [validations]="{}"></lib-form-input-group>
    </form>
  `,
})
class FormViewHostComponent {
  public readonly REQUIRED: string = REQUIRED;
  public readonly form: FormGroup = new FormGroup({
    name: new FormControl<string | null>('', Validators.required),
    quantity: new FormControl<number | null>(null, Validators.required),
    code: new FormControl<string | null>('', Validators.required),
  });
  public readonly formService: FormService = inject(FormService);

  constructor() {
    this.formService.initializeForm(this.form);
    this.formService.beginEdit();
  }
}

/** Controls on the fields' own tags, with an app help text on each. */
@Component({
  imports: [FormInputGroupComponent, FormInputComponent, ReactiveFormsModule],
  template: `
    <p id="email-help">We never share it.</p>
    <lib-form-input-group
      class="email"
      describedBy="email-help"
      label="Email"
      [formControl]="email"
      [validations]="{ required: REQUIRED }"
    ></lib-form-input-group>
    <lib-form-input class="bare" describedBy="bare-help" [formControl]="bare"></lib-form-input>
  `,
})
class OnTheTagHostComponent {
  public readonly REQUIRED: string = REQUIRED;
  public readonly email: FormControl<string | null> = new FormControl<string | null>('', Validators.required);
  public readonly bare: FormControl<string | null> = new FormControl<string | null>('', Validators.required);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await fixture.whenStable();
  await Promise.resolve();
  await fixture.whenStable();
}

function field(fixture: ComponentFixture<unknown>, selector: string): HTMLInputElement {
  return fixture.nativeElement.querySelector(`${selector} input`);
}

/** The error message the input names in `aria-describedby`, if it names one. */
function message(fixture: ComponentFixture<unknown>, input: HTMLInputElement): HTMLElement | null {
  const ids: string[] = (input.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
  const errors: string | undefined = ids.find((id: string) => id.endsWith('-errors'));
  return errors ? fixture.nativeElement.querySelector(`[id="${errors}"]`) : null;
}

describe('FormInputGroupComponent error message for assistive technology', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
  });

  describe('in a form view, with controlName', () => {
    let fixture: ComponentFixture<FormViewHostComponent>;

    beforeEach(async () => {
      fixture = TestBed.createComponent(FormViewHostComponent);
      await settle(fixture);
    });

    it('marks nothing while the invalid field is untouched and shows no message', () => {
      const input: HTMLInputElement = field(fixture, '.name');

      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(input.hasAttribute('aria-describedby')).toBe(false);
    });

    it('marks the touched invalid field and points it at the message', async () => {
      fixture.componentInstance.form.get('name')!.markAsTouched();
      await settle(fixture);
      const input: HTMLInputElement = field(fixture, '.name');

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toBe('name-errors');
      expect(message(fixture, input)?.textContent).toContain(REQUIRED);
    });

    it('drops both once the field is valid again', async () => {
      const control: FormControl = <FormControl>fixture.componentInstance.form.get('name');
      control.markAsTouched();
      await settle(fixture);
      control.setValue('Ana');
      await settle(fixture);
      const input: HTMLInputElement = field(fixture, '.name');

      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(input.hasAttribute('aria-describedby')).toBe(false);
    });

    it('describes a number field by its message too', async () => {
      fixture.componentInstance.form.get('quantity')!.markAsTouched();
      await settle(fixture);
      const input: HTMLInputElement = field(fixture, '.quantity');

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(message(fixture, input)?.textContent).toContain(REQUIRED);
    });

    it('marks an error without a message as invalid, but points at no message', async () => {
      fixture.componentInstance.form.get('code')!.markAsTouched();
      await settle(fixture);
      const input: HTMLInputElement = field(fixture, '.unlisted');

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.hasAttribute('aria-describedby')).toBe(false);
    });
  });

  describe('with the control on the tag', () => {
    let fixture: ComponentFixture<OnTheTagHostComponent>;

    beforeEach(async () => {
      fixture = TestBed.createComponent(OnTheTagHostComponent);
      await settle(fixture);
    });

    it('keeps the app help text, and adds the message after it once touched', async () => {
      const input: HTMLInputElement = field(fixture, '.email');
      expect(input.getAttribute('aria-describedby')).toBe('email-help');
      expect(input.hasAttribute('aria-invalid')).toBe(false);

      fixture.componentInstance.email.markAsTouched();
      await settle(fixture);

      const ids: string[] = input.getAttribute('aria-describedby')!.split(' ');
      expect(ids[0]).toBe('email-help');
      expect(ids).toHaveLength(2);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(message(fixture, input)?.textContent).toContain(REQUIRED);
    });

    it('marks a bare lib-form-input and passes its describedBy through', async () => {
      const input: HTMLInputElement = field(fixture, '.bare');
      expect(input.getAttribute('aria-describedby')).toBe('bare-help');
      expect(input.hasAttribute('aria-invalid')).toBe(false);

      fixture.componentInstance.bare.markAsTouched();
      await settle(fixture);

      expect(input.getAttribute('aria-invalid')).toBe('true');
    });
  });
});
