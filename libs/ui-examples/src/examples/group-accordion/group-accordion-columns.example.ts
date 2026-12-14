import { Component, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  FormGroupComponent,
  FormInputGroupComponent,
  FormService,
  GroupAccordionComponent,
} from '@zambon-dev/ui/library';

/**
 * Field groups in an accordion. The groups sit in columns that follow the accordion's own width:
 * one under 640px, two from 640px and three from 960px. Narrow the pane and the columns drop,
 * whatever the width of the screen.
 */
@Component({
  selector: 'example-group-accordion-columns',
  imports: [FormGroupComponent, FormInputGroupComponent, GroupAccordionComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form" class="p-4" [style.max-width]="paneWidth()">
      <lib-group-accordion label="Customer">
        <lib-form-group label="Contact">
          <lib-form-input-group controlName="name" label="Name"></lib-form-input-group>
          <lib-form-input-group controlName="email" label="Email" type="email"></lib-form-input-group>
        </lib-form-group>
        <lib-form-group label="Address">
          <lib-form-input-group controlName="street" label="Street"></lib-form-input-group>
          <lib-form-input-group controlName="city" label="City"></lib-form-input-group>
        </lib-form-group>
        <lib-form-group label="Billing">
          <lib-form-input-group controlName="taxId" label="Tax ID"></lib-form-input-group>
          <lib-form-input-group controlName="terms" label="Payment terms"></lib-form-input-group>
        </lib-form-group>
      </lib-group-accordion>
    </form>
  `,
})
export class GroupAccordionColumnsExample {
  /** How wide the pane around the accordion may grow, as a CSS length. */
  public readonly paneWidth = input('72rem');

  protected readonly form = new FormGroup({
    name: new FormControl<string>('Ada Lovelace', { nonNullable: true }),
    email: new FormControl<string>('ada@example.com', { nonNullable: true }),
    street: new FormControl<string>('12 Analytical Row', { nonNullable: true }),
    city: new FormControl<string>('London', { nonNullable: true }),
    taxId: new FormControl<string>('GB-104-2231', { nonNullable: true }),
    terms: new FormControl<string>('30 days', { nonNullable: true }),
  });
}
