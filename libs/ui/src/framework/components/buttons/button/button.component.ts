import { Component, forwardRef, input, InputSignal, output, OutputEmitterRef } from '@angular/core';
import { RibbonButtonComponent, RibbonGroupChild } from '@zambon-dev/ui/library';
import { BaseButton } from '../base-button';

/**
 * Generic ribbon button with the framework's access check. Set its label, icon and colour, and
 * handle `action`.
 */
@Component({
  selector: 'framework-button',
  templateUrl: './button.component.html',
  imports: [RibbonButtonComponent],
  providers: [{ provide: RibbonGroupChild, useExisting: forwardRef(() => ButtonComponent) }],
})
export class ButtonComponent extends BaseButton {
  //#region ViewChilds, Inputs, Outputs
  /** Tailwind text-colour class for the icon. Defaults to `text-action-icon`. */
  public readonly color: InputSignal<string> = input('text-action-icon');
  /** Font Awesome icon class, such as `fa-plus`. No icon when unset. */
  public readonly icon: InputSignal<string | undefined> = input<string>();
  /** Translation key of the button's label. Defaults to `''`. */
  public readonly label: InputSignal<string> = input('');

  /**
   * Whether the button is the chosen one of a set, or a switch that is on. Leave it unset, the
   * default, for a button that only runs an action.
   */
  public readonly pressed: InputSignal<boolean | undefined> = input<boolean>();

  /**
   * Emits when the button is clicked while enabled, visible and its access check has returned.
   * Carries the `id` of the chosen option, or `undefined` for a button without `options`.
   */
  public readonly action: OutputEmitterRef<string | undefined> = output<string | undefined>();
  //#endregion

  //#region Variables
  //#endregion

  //#region Properties
  //#endregion

  //#region Constructor and Angular life cycle methods
  //#endregion

  //#region Event handlers
  protected onButtonClicked(optionId?: string): void {
    if (this.disabled() || !this.isAccessLoaded() || !this.isVisible()) {
      return;
    }

    this.action.emit(optionId);
  }
  //#endregion

  //#region Public methods
  //#endregion

  //#region Private methods
  //#endregion
}
