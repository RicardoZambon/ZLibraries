import { afterNextRender, Component, DestroyRef, inject, Signal, viewChild } from '@angular/core';
import { ButtonComponent, ModalComponent } from '@zambon-dev/ui/library';

/**
 * A modal that is already open, with a text field in its body. It shows the dialog background
 * (`--modal-bg`), the title, the close icon (`--modal-close`) and a field on that background, so a
 * theme can be checked in both light and dark without a click.
 */
@Component({
  selector: 'example-modal-open',
  imports: [ButtonComponent, ModalComponent],
  template: `
    <div class="p-4">
      <lib-button intent="primary" (click)="modal().toggleModal()">Reopen modal</lib-button>

      <lib-modal #modal title="Rename record" size="md">
        <div body class="grid gap-3 text-sm">
          <p>The name shows in every list that holds this record.</p>
          <label class="grid gap-1">
            Name
            <input class="form-input" type="text" value="Quarterly report" />
          </label>
        </div>

        <div footer>
          <lib-button intent="primary" (click)="modal().toggleModal()">Save</lib-button>
        </div>
      </lib-modal>
    </div>
  `,
})
export class ModalOpenExample {
  protected readonly modal: Signal<ModalComponent> = viewChild.required<ModalComponent>('modal');

  constructor() {
    afterNextRender(() => this.modal().toggleModal());
    // The open state is a class on <body>, which outlives this example when another story loads.
    inject(DestroyRef).onDestroy(() => this.modal().closeModal());
  }
}
