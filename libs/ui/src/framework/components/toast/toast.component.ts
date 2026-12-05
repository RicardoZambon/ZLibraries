import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  InputSignal,
  output,
  OutputEmitterRef,
  Signal,
  signal,
  WritableSignal,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Toast, ToastIntent } from './toast.models';

const ICONS: Readonly<Record<ToastIntent, string>> = {
  error: 'fa-solid fa-circle-exclamation',
  info: 'fa-solid fa-circle-info',
  success: 'fa-solid fa-circle-check',
  warning: 'fa-solid fa-triangle-exclamation',
};

/**
 * One toast: an intent icon, the message and a close button. `ToastService` renders these for you;
 * you only need this component to show a toast in a place of your own.
 */
@Component({
  selector: 'framework-toast',
  templateUrl: './toast.component.html',
  styleUrls: ['./toast.component.scss'],
  imports: [TranslatePipe],
  host: {
    class: 'framework-toast',
    '[attr.data-intent]': 'toast().intent',
    '[attr.role]': 'role()',
    '[attr.aria-live]': 'ariaLive()',
    'aria-atomic': 'true',
    '(mouseenter)': 'setHovered(true)',
    '(mouseleave)': 'setHovered(false)',
    '(focusin)': 'setFocused(true)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class ToastComponent {
  //#region ViewChilds, Inputs, Outputs
  /** The toast to show. */
  public readonly toast: InputSignal<Toast> = input.required<Toast>();

  /** Emits when the user presses the close button. */
  public readonly closed: OutputEmitterRef<void> = output<void>();
  /** Emits `true` when the pointer or focus enters the toast and `false` when both have left it. */
  public readonly pausedChange: OutputEmitterRef<boolean> = output<boolean>();
  //#endregion

  //#region Variables
  private readonly elementRef: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly isFocused: WritableSignal<boolean> = signal(false);
  private readonly isHovered: WritableSignal<boolean> = signal(false);
  //#endregion

  //#region Properties
  /** An error interrupts the screen reader; the other intents wait for it to finish. */
  protected readonly ariaLive: Signal<'assertive' | 'polite'> = computed(() =>
    this.toast().intent === 'error' ? 'assertive' : 'polite',
  );
  /** Font Awesome classes of the intent icon. */
  protected readonly iconClass: Signal<string> = computed(() => ICONS[this.toast().intent]);
  /** Whether the pointer or the focus is inside the toast. */
  protected readonly isPaused: Signal<boolean> = computed(() => this.isHovered() || this.isFocused());
  protected readonly role: Signal<'alert' | 'status'> = computed(() =>
    this.toast().intent === 'error' ? 'alert' : 'status',
  );
  //#endregion

  //#region Event handlers
  protected onFocusOut(event: FocusEvent): void {
    // Focus moving from the toast to its own close button is not leaving it.
    const next: EventTarget | null = event.relatedTarget;
    if (next instanceof Node && this.elementRef.nativeElement.contains(next)) {
      return;
    }
    this.setFocused(false);
  }

  protected setFocused(value: boolean): void {
    this.update(this.isFocused, value);
  }

  protected setHovered(value: boolean): void {
    this.update(this.isHovered, value);
  }
  //#endregion

  //#region Private methods
  private update(target: WritableSignal<boolean>, value: boolean): void {
    const wasPaused: boolean = this.isPaused();
    target.set(value);
    const paused: boolean = this.isPaused();
    if (paused !== wasPaused) {
      this.pausedChange.emit(paused);
    }
  }
  //#endregion
}
