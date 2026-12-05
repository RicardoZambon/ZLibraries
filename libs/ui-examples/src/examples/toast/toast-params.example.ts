import { Component, inject } from '@angular/core';
import { ToastService } from '@zambon-dev/ui/framework';
import { ButtonComponent } from '@zambon-dev/ui/library';

/**
 * The message is a translation key. `params` fills its placeholders, here
 * `'{{ count }} records deleted.'`.
 */
@Component({
  selector: 'example-toast-params',
  imports: [ButtonComponent],
  template: `
    <div class="p-4">
      <lib-button intent="danger" icon="fa-solid fa-trash" (click)="delete()">Delete 3 records</lib-button>
    </div>
  `,
})
export class ToastParamsExample {
  private readonly toast: ToastService = inject(ToastService);

  protected delete(): void {
    this.toast.success('Example-Toast-RecordsDeleted', { params: { count: 3 } });
  }
}
