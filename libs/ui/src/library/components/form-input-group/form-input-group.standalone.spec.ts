import { Component, inject, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';
import { FormService } from '../../services';
import { FormInputComponent } from '../form-input/form-input.component';
import { FormInputGroupComponent } from './form-input-group.component';

const REQUIRED = 'Required.';

/** A sign-in form: no form view, no FormService, no [formGroup]. Each field binds its own control. */
@Component({
  imports: [FormInputGroupComponent, FormInputComponent, ReactiveFormsModule],
  template: `
    <lib-form-input-group
      class="email"
      label="Email"
      [formControl]="email"
      [validations]="{ required: REQUIRED }"
    ></lib-form-input-group>
    <lib-form-input-group class="password" label="Password" type="password" [formControl]="password">
    </lib-form-input-group>
    <lib-form-input class="bare" [formControl]="bare"></lib-form-input>
    <lib-form-input class="remember" type="checkbox" [formControl]="remember"></lib-form-input>
  `,
})
class ReactiveHostComponent {
  public readonly REQUIRED: string = REQUIRED;
  public readonly email: FormControl<string | null> = new FormControl<string | null>('', Validators.required);
  public readonly password: FormControl<string | null> = new FormControl<string | null>('');
  public readonly bare: FormControl<string | null> = new FormControl<string | null>('first');
  public readonly remember: FormControl<boolean | null> = new FormControl<boolean | null>(false);
}

@Component({
  imports: [FormInputGroupComponent, FormsModule],
  template: `
    <lib-form-input-group
      label="User"
      required
      [(ngModel)]="user"
      [validations]="{ required: REQUIRED }"
    ></lib-form-input-group>
  `,
})
class NgModelHostComponent {
  public readonly REQUIRED: string = REQUIRED;
  public user = 'ana';
}

/** A [formGroup] with `controlName`, as before, but without a FormService. */
@Component({
  imports: [FormInputGroupComponent, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <lib-form-input-group controlName="name" label="Name"></lib-form-input-group>
      <lib-form-input-group label="Code" formControlName="code"></lib-form-input-group>
    </form>
  `,
})
class FormGroupHostComponent {
  public readonly form: FormGroup = new FormGroup({
    name: new FormControl<string | null>('first'),
    code: new FormControl<string | null>('A1'),
  });
}

/** A form view: the FormService decides between read-only text and an input, as it always has. */
@Component({
  imports: [FormInputGroupComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form">
      <lib-form-input-group controlName="name" label="Name"></lib-form-input-group>
    </form>
  `,
})
class FormViewHostComponent {
  public readonly form: FormGroup = new FormGroup({ name: new FormControl<string | null>('first') });
  public readonly formService: FormService = inject(FormService);

  constructor() {
    this.formService.initializeForm(this.form);
  }
}

/**
 * Fields bound on their own tag under an idle FormService, as inside a details view in view mode or
 * the filters popover. The service belongs to the view around them, not to these controls.
 */
@Component({
  imports: [FormInputGroupComponent, FormInputComponent, FormsModule, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <lib-form-input-group class="grouped" label="Search" [formControl]="search"></lib-form-input-group>
    <lib-form-input class="bare" [formControl]="code"></lib-form-input>
    <lib-form-input-group class="modelled" label="Note" [(ngModel)]="note"></lib-form-input-group>
  `,
})
class UnderFormServiceHostComponent {
  public readonly search: FormControl<string | null> = new FormControl<string | null>('abc');
  public readonly code: FormControl<string | null> = new FormControl<string | null>('X1');
  public note = 'hello';
  public readonly formService: FormService = inject(FormService);

  constructor() {
    // An idle service, in view mode and loading, with a disabled form of its own.
    this.formService.initializeForm(new FormGroup({}));
    this.formService.loading = true;
  }
}

/** The app swaps the control bound to the field. */
@Component({
  imports: [FormInputGroupComponent, ReactiveFormsModule],
  template: `
    <lib-form-input-group label="Value" [formControl]="current()" [validations]="{ required: REQUIRED }">
    </lib-form-input-group>
  `,
})
class SwappedControlHostComponent {
  public readonly REQUIRED: string = REQUIRED;
  public readonly first: FormControl<string | null> = new FormControl<string | null>('kept');
  public readonly second: FormControl<string | null> = new FormControl<string | null>('', Validators.required);
  public readonly current: WritableSignal<FormControl<string | null>> = signal(this.first);
}

function type(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  // ngModel writes its value on a microtask, after the first change detection.
  await fixture.whenStable();
  await Promise.resolve();
  await fixture.whenStable();
}

describe('Form fields outside a form view', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
  });

  describe('with [formControl]', () => {
    let fixture: ComponentFixture<ReactiveHostComponent>;
    let host: ReactiveHostComponent;

    function input(name: string): HTMLInputElement {
      return fixture.nativeElement.querySelector(`.${name} input`);
    }

    beforeEach(async () => {
      fixture = TestBed.createComponent(ReactiveHostComponent);
      host = fixture.componentInstance;
      await settle(fixture);
    });

    it('renders an input, not read-only text, and links the label to it', () => {
      const email: HTMLElement = fixture.nativeElement.querySelector('.email');
      const label: HTMLLabelElement = email.querySelector('label')!;

      expect(email.querySelector('.value')).toBeNull();
      expect(label.textContent).toContain('Email');
      expect(label.htmlFor).toBe(input('email').id);
    });

    it('carries the value both ways', async () => {
      type(input('email'), 'ana@example.com');
      expect(host.email.value).toBe('ana@example.com');

      host.email.setValue('bia@example.com');
      await settle(fixture);
      expect(input('email').value).toBe('bia@example.com');

      type(input('bare'), 'second');
      expect(host.bare.value).toBe('second');
    });

    it('shows the validation message once the field is left empty', async () => {
      expect(fixture.nativeElement.querySelector('.email .validations')).toBeNull();

      input('email').dispatchEvent(new Event('blur'));
      await settle(fixture);

      expect(host.email.touched).toBe(true);
      expect(fixture.nativeElement.querySelector('.email .validations')?.textContent).toContain(REQUIRED);
      expect(input('email').classList).toContain('invalid');
    });

    it('shows the message when the form marks every field as touched', async () => {
      host.email.markAsTouched();
      await settle(fixture);

      expect(fixture.nativeElement.querySelector('.email .validations')?.textContent).toContain(REQUIRED);
    });

    it('disables and enables the input with the control', async () => {
      host.email.disable();
      host.bare.disable();
      await settle(fixture);
      expect(input('email').disabled).toBe(true);
      expect(input('bare').disabled).toBe(true);

      host.email.enable();
      await settle(fixture);
      expect(input('email').disabled).toBe(false);
    });

    it('renders a password input', () => {
      expect(input('password').type).toBe('password');
      type(input('password'), 's3cret');
      expect(host.password.value).toBe('s3cret');
    });

    it('binds a checkbox', async () => {
      const checkbox: HTMLInputElement = input('remember');
      checkbox.click();
      expect(host.remember.value).toBe(true);

      host.remember.setValue(false);
      await settle(fixture);
      expect(checkbox.checked).toBe(false);
    });

    it('does not mark the control dirty when the value is written from outside', async () => {
      host.email.setValue('x');
      host.email.disable();
      host.email.enable();
      await settle(fixture);

      expect(host.email.dirty).toBe(false);
    });
  });

  describe('with [(ngModel)]', () => {
    let fixture: ComponentFixture<NgModelHostComponent>;

    beforeEach(async () => {
      fixture = TestBed.createComponent(NgModelHostComponent);
      await settle(fixture);
    });

    it('carries the value both ways', () => {
      const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
      expect(input.value).toBe('ana');

      type(input, 'bia');
      expect(fixture.componentInstance.user).toBe('bia');
    });

    it('shows the validation message of the required attribute', async () => {
      const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
      type(input, '');
      input.dispatchEvent(new Event('blur'));
      await settle(fixture);

      expect(fixture.nativeElement.querySelector('.validations')?.textContent).toContain(REQUIRED);
    });
  });

  describe('inside a [formGroup] without a FormService', () => {
    let fixture: ComponentFixture<FormGroupHostComponent>;

    beforeEach(async () => {
      fixture = TestBed.createComponent(FormGroupHostComponent);
      await settle(fixture);
    });

    it('renders inputs for controlName and formControlName', () => {
      const inputs: HTMLInputElement[] = Array.from(fixture.nativeElement.querySelectorAll('input'));
      expect(inputs.map((input: HTMLInputElement) => input.value)).toEqual(['first', 'A1']);
      expect(fixture.nativeElement.querySelector('.value')).toBeNull();
    });

    it('carries typed values into the form', () => {
      const inputs: HTMLInputElement[] = Array.from(fixture.nativeElement.querySelectorAll('input'));
      type(inputs[0], 'second');
      type(inputs[1], 'B2');

      expect(fixture.componentInstance.form.getRawValue()).toEqual({ name: 'second', code: 'B2' });
    });

    it('shows a disabled input when the form is disabled', async () => {
      fixture.componentInstance.form.disable();
      await settle(fixture);

      const inputs: HTMLInputElement[] = Array.from(fixture.nativeElement.querySelectorAll('input'));
      expect(inputs.map((input: HTMLInputElement) => input.disabled)).toEqual([true, true]);
    });
  });

  describe('with the control on the tag under an idle FormService', () => {
    let fixture: ComponentFixture<UnderFormServiceHostComponent>;
    let host: UnderFormServiceHostComponent;

    function input(name: string): HTMLInputElement {
      return fixture.nativeElement.querySelector(`.${name} input`);
    }

    beforeEach(async () => {
      fixture = TestBed.createComponent(UnderFormServiceHostComponent);
      host = fixture.componentInstance;
      await settle(fixture);
    });

    it('renders inputs, not read-only text or a loading placeholder', () => {
      expect(fixture.nativeElement.querySelector('.value')).toBeNull();
      expect(fixture.nativeElement.querySelector('lib-skeleton')).toBeNull();
      expect(input('grouped').value).toBe('abc');
      expect(input('bare').value).toBe('X1');
      expect(input('modelled').value).toBe('hello');
    });

    it('takes the disabled state from the control, not the service', async () => {
      expect(input('grouped').disabled).toBe(false);

      host.search.disable();
      await settle(fixture);
      expect(input('grouped').disabled).toBe(true);
      expect(input('bare').disabled).toBe(false);
    });

    it('carries typed values into the controls', () => {
      type(input('grouped'), 'def');
      type(input('modelled'), 'bye');

      expect(host.search.value).toBe('def');
      expect(fixture.componentInstance.note).toBe('bye');
    });
  });

  describe('when the app binds another control', () => {
    let fixture: ComponentFixture<SwappedControlHostComponent>;
    let host: SwappedControlHostComponent;

    function message(): string | undefined {
      return fixture.nativeElement.querySelector('.validations')?.textContent?.trim();
    }

    beforeEach(async () => {
      fixture = TestBed.createComponent(SwappedControlHostComponent);
      host = fixture.componentInstance;
      await settle(fixture);
    });

    it("shows the new control's value and errors", async () => {
      expect(fixture.nativeElement.querySelector('input').value).toBe('kept');

      host.current.set(host.second);
      await settle(fixture);
      expect(fixture.nativeElement.querySelector('input').value).toBe('');
      expect(message()).toBeUndefined();

      host.second.markAsTouched();
      await settle(fixture);
      expect(message()).toContain(REQUIRED);
      expect(fixture.nativeElement.querySelector('input').classList).toContain('invalid');
    });

    it('reports blur to the new control only', async () => {
      host.current.set(host.second);
      await settle(fixture);

      fixture.nativeElement.querySelector('input').dispatchEvent(new Event('blur'));
      await settle(fixture);

      expect(host.second.touched).toBe(true);
      expect(host.first.touched).toBe(false);
      expect(message()).toContain(REQUIRED);
    });
  });

  describe('inside a form view', () => {
    it('still shows read-only text in view mode and an input in edit mode', async () => {
      const fixture: ComponentFixture<FormViewHostComponent> = TestBed.createComponent(FormViewHostComponent);
      await settle(fixture);

      expect(fixture.nativeElement.querySelector('.value')?.textContent).toBe('first');
      expect(fixture.nativeElement.querySelector('input')).toBeNull();

      fixture.componentInstance.formService.beginEdit();
      await settle(fixture);

      expect(fixture.nativeElement.querySelector('.value')).toBeNull();
      expect(fixture.nativeElement.querySelector('input')?.value).toBe('first');
    });
  });
});
