import { Component, inject, signal, WritableSignal } from '@angular/core';
import { ToastService } from '@zambon-dev/ui/framework';
import { ButtonComponent } from '@zambon-dev/ui/library';

/**
 * An error with a title stays until it is closed. Keep the id that `error()` returns to close it from
 * code, for example once the user retries.
 */
@Component({
  selector: 'example-toast-persistent',
  imports: [ButtonComponent],
  template: `
    <div class="flex flex-wrap items-center gap-3 p-4">
      <lib-button intent="danger" (click)="fail()">Show error</lib-button>
      <lib-button [disabled]="lastId() === undefined" (click)="dismiss()">Dismiss it</lib-button>
      <lib-button intent="ghost" (click)="toast.dismissAll()">Dismiss all</lib-button>
    </div>
  `,
})
export class ToastPersistentExample {
  protected readonly lastId: WritableSignal<number | undefined> = signal(undefined);
  protected readonly toast: ToastService = inject(ToastService);

  protected dismiss(): void {
    const id: number | undefined = this.lastId();
    if (id !== undefined) {
      this.toast.dismiss(id);
      this.lastId.set(undefined);
    }
  }

  protected fail(): void {
    this.lastId.set(
      this.toast.error('The server did not answer. Check your connection and try again.', {
        title: 'Export failed',
      }),
    );
  }
}
