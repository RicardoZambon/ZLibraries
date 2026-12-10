import { Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonComponent, FormGroupComponent, FormInputGroupComponent } from '@zambon-dev/ui/library';

/**
 * A sign-in form outside any form view: no `FormService` and no `[formGroup]`. Each field binds its
 * own control with `[formControl]`, or a property with `[(ngModel)]`.
 */
@Component({
  selector: 'example-form-input-group-standalone',
  imports: [ButtonComponent, FormGroupComponent, FormInputGroupComponent, FormsModule, ReactiveFormsModule],
  template: `
    <form class="p-4 max-w-md" (ngSubmit)="signIn()">
      <lib-form-group label="Sign in">
        <lib-form-input-group
          label="Email"
          type="email"
          [formControl]="email"
          [validations]="{ required: 'Enter your email', email: 'Enter a valid email' }"
        ></lib-form-input-group>
        <lib-form-input-group
          label="Password"
          type="password"
          [formControl]="password"
          [validations]="{ required: 'Enter your password' }"
        ></lib-form-input-group>
        <lib-form-input-group label="Workspace" [formControl]="workspace"></lib-form-input-group>
        <lib-form-input-group
          label="Remember me"
          name="remember"
          type="checkbox"
          [(ngModel)]="remember"
        ></lib-form-input-group>
      </lib-form-group>
      <div class="mt-4 flex justify-end">
        <lib-button intent="primary" type="submit">Sign in</lib-button>
      </div>
    </form>
  `,
})
export class FormInputGroupStandaloneExample {
  protected readonly email = new FormControl<string>('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  protected readonly password = new FormControl<string>('', { nonNullable: true, validators: [Validators.required] });
  /** Disabled: the field shows a disabled input, not read-only text. */
  protected readonly workspace = new FormControl<string>({ value: 'Main', disabled: true }, { nonNullable: true });
  protected remember = true;

  protected signIn(): void {
    // Shows every message at once, the way a submit does.
    this.email.markAsTouched();
    this.password.markAsTouched();
  }
}
