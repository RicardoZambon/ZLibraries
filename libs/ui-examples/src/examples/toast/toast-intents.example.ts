import { Component, inject } from '@angular/core';
import { ToastService } from '@zambon-dev/ui/framework';
import { ButtonComponent } from '@zambon-dev/ui/library';

/**
 * One button per intent. Success, info and warning close after five seconds. An error stays until
 * the user closes it.
 */
@Component({
  selector: 'example-toast-intents',
  imports: [ButtonComponent],
  template: `
    <div class="flex flex-wrap items-center gap-3 p-4">
      <lib-button intent="primary" (click)="toast.success('Record saved.')">Success</lib-button>
      <lib-button (click)="toast.info('A new version is available.')">Info</lib-button>
      <lib-button (click)="toast.warning('Your session expires in 5 minutes.')">Warning</lib-button>
      <lib-button intent="danger" (click)="toast.error('Export failed.')">Error</lib-button>
    </div>
  `,
})
export class ToastIntentsExample {
  protected readonly toast: ToastService = inject(ToastService);
}
