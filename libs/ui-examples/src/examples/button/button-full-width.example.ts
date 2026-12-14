import { Component } from '@angular/core';
import { ButtonComponent } from '@zambon-dev/ui/library';

/** `fullWidth` stretches the button across its container, as on a narrow form. */
@Component({
  selector: 'example-button-full-width',
  imports: [ButtonComponent],
  template: `
    <div class="flex flex-col gap-3 p-4" style="max-width: 20rem">
      <lib-button intent="primary" [fullWidth]="true">Continue</lib-button>
      <lib-button intent="secondary" icon="fa-solid fa-arrow-left" [fullWidth]="true">Back</lib-button>
    </div>
  `,
})
export class ButtonFullWidthExample {}
