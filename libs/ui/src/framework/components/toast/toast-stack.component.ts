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
    /*
     * The stack scrolls when the toasts outgrow the screen, and a scrolling box clips what is drawn
     * outside it. Flush with the toasts, that cut their shadows at the sides and left grey squares
     * in the corners. The padding gives the shadow room inside the box; the overlay sits 0.5rem
     * past the screen edge, so the toasts still keep 1rem from it. The padding takes no clicks:
     * only the toasts do.
     */
    :host {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      box-sizing: border-box;
      padding: 1.5rem;
      /* 24rem of toast plus the padding, or the whole pane on a narrow screen; kept to the right. */
      width: min(27rem, 100%);
      margin-left: auto;
      max-height: calc(100vh + 1rem);
      overflow-y: auto;
      pointer-events: none;
    }
  `,
  host: { class: 'framework-toast-stack' },
})
export class ToastStackComponent {
  protected readonly source: ToastStackSource = inject(TOAST_STACK_SOURCE);
}
