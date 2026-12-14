import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  InputSignal,
  Signal,
  viewChild,
} from '@angular/core';

/** What the button is for, which is what decides how loud it looks. */
export type ButtonIntent = 'primary' | 'secondary' | 'danger' | 'ghost';

/** The kind of popup a button opens, as `aria-haspopup` names it. `true` stands for a menu. */
export type ButtonHasPopup = boolean | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog';

/**
 * The one button.
 *
 * It replaces the global `.btn` classes, which generated 154 variants by interpolating Tailwind
 * colour names -- `btn blue-500`, `btn red-700` -- in a `@for` loop. Those named a palette entry
 * rather than a purpose, so a screen's buttons were a colour decision taken 154 times, and none of
 * them could follow a theme. An intent says what the button is for and lets the theme decide what
 * that looks like.
 *
 * `lib-ribbon-button` is deliberately not folded in here. It is a different shape -- icon above
 * label, large hit area, an options menu -- and merging the two would produce one component with
 * two personalities. They share the tokens instead.
 *
 * There is no click output: the inner element is a real `<button>`, so a `(click)` bound on
 * `<lib-button>` receives the bubbled event, and a disabled button emits nothing to bubble. For the
 * same reason `type="submit"` works from inside a form with no wiring.
 */
@Component({
  selector: 'lib-button',
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.is-full-width]': 'fullWidth()',
  },
})
export class ButtonComponent {
  //#region Inputs
  /** What the button is for. Governs fill and text colour. */
  public readonly intent: InputSignal<ButtonIntent> = input<ButtonIntent>('secondary');

  /** Native button type. `submit` works because the rendered button is inside the host's form. */
  public readonly type: InputSignal<'button' | 'submit' | 'reset'> = input<'button' | 'submit' | 'reset'>('button');

  /** Disables the native button, so it cannot be clicked or focused. Defaults to `false`. */
  public readonly disabled: InputSignal<boolean> = input(false);

  /** Shows a spinner, announces `aria-busy` and blocks activation -- by the keyboard too. */
  public readonly loading: InputSignal<boolean> = input(false);

  /** Transient confirmation. Blocks activation so the action cannot be fired twice. */
  public readonly success: InputSignal<boolean> = input(false);

  /** Transient failure. Leaves the button usable so the action can be retried. */
  public readonly error: InputSignal<boolean> = input(false);

  /** Font Awesome classes for a leading icon, e.g. `fa-solid fa-floppy-disk`. */
  public readonly icon: InputSignal<string | undefined> = input<string>();

  /** Required when the button has an icon and no text. */
  public readonly ariaLabel: InputSignal<string | undefined> = input<string>();

  /**
   * For a button that opens a menu or a panel: whether it is open now. Sets `aria-expanded` on the
   * native button. Leave it unset on a button that opens nothing, so no attribute is rendered.
   */
  public readonly ariaExpanded: InputSignal<boolean | undefined> = input<boolean>();

  /** For a button that opens a popup: what kind. Sets `aria-haspopup` on the native button. */
  public readonly ariaHasPopup: InputSignal<ButtonHasPopup | undefined> = input<ButtonHasPopup>();

  /**
   * Stretches the button to the full width of its container. The label stays centred. Defaults to
   * `false`, where the button is as wide as its content.
   */
  public readonly fullWidth: InputSignal<boolean> = input(false);
  //#endregion

  //#region ViewChilds
  private readonly nativeButton: Signal<ElementRef<HTMLButtonElement>> =
    viewChild.required<ElementRef<HTMLButtonElement>>('nativeButton');
  //#endregion

  //#region Properties
  /** Loading and success both stand for "this action is settled"; error is retryable. */
  protected readonly isBlocked: Signal<boolean> = computed(() => this.disabled() || this.loading() || this.success());
  //#endregion

  //#region Public methods
  /**
   * Moves focus to the native button, for example back to a menu trigger when its menu closes. A
   * blocked button cannot take focus, so the call then does nothing.
   *
   * Call it only after the button has rendered, for example from an event handler or
   * `afterNextRender`. Before the first render the native button does not exist yet, and the
   * call throws.
   */
  public focus(options?: FocusOptions): void {
    this.nativeButton().nativeElement.focus(options);
  }
  //#endregion
}
