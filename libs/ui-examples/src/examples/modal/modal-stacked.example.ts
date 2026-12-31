import { Component } from '@angular/core';
import { ButtonComponent, ModalComponent } from '@zambon-dev/ui/library';

/**
 * A modal that opens another one over itself. Escape and the close buttons act on the one on top,
 * and the focus goes back to the button that opened it. The first modal's text is longer than the
 * screen, so its body scrolls while the header and the footer stay in place.
 */
@Component({
  selector: 'example-modal-stacked',
  imports: [ButtonComponent, ModalComponent],
  template: `
    <div class="p-4">
      <lib-button intent="primary" (click)="terms.toggleModal()">Review terms</lib-button>

      <lib-modal #terms title="Terms of use" size="md">
        <div body class="grid gap-3 text-sm">
          @for (clause of clauses; track clause) {
            <p>{{ clause }}. Records stay available for as long as the account is active.</p>
          }
        </div>

        <div footer>
          <lib-button intent="danger" (click)="confirmation.toggleModal()">Decline</lib-button>
        </div>
      </lib-modal>

      <lib-modal #confirmation title="Decline the terms?" size="sm" closeButtonText="Go back">
        <p body class="text-sm">You cannot use the application without them.</p>

        <div footer>
          <lib-button intent="danger" (click)="confirmation.closeModal(); terms.closeModal()">Decline</lib-button>
        </div>
      </lib-modal>
    </div>
  `,
})
export class ModalStackedExample {
  protected readonly clauses: number[] = Array.from({ length: 40 }, (_: unknown, index: number) => index + 1);
}
