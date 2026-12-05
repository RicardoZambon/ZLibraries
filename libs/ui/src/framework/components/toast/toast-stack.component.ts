import { Component, inject, InjectionToken, Signal } from '@angular/core';
import { ToastComponent } from './toast.component';
import { Toast } from './toast.models';

/** What the stack reads and calls. `ToastService` provides itself under this token. */
export interface ToastStackSource {
  readonly toasts: Signal<readonly Toast[]>;
  dismiss(id: number): void;
  pause(id: number): void;
  resume(id: number): void;
}

/**
 * Hands the service to the stack without the stack importing the service, which imports the stack.
 * Internal: not exported from the package.
 */
export const TOAST_STACK_SOURCE: InjectionToken<ToastStackSource> = new InjectionToken<ToastStackSource>(
  'TOAST_STACK_SOURCE',
);

/** The column of toasts that `ToastService` places in a corner of the screen. Internal. */
@Component({
  selector: 'framework-toast-stack',
  imports: [ToastComponent],
  template: `
    @for (toast of source.toasts(); track toast.id) {
      <framework-toast
        [toast]="toast"
        (closed)="source.dismiss(toast.id)"
        (pausedChange)="$event ? source.pause(toast.id) : source.resume(toast.id)"
      />
    }
  `,
  styles: `
    /* Margins come from the overlay position. Empty, the stack has no height and blocks nothing. */
    :host {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      box-sizing: border-box;
      width: min(24rem, calc(100vw - 2rem));
      max-height: calc(100vh - 2rem);
      overflow-y: auto;
    }
  `,
  host: { class: 'framework-toast-stack' },
})
export class ToastStackComponent {
  protected readonly source: ToastStackSource = inject(TOAST_STACK_SOURCE);
}
