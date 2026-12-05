import { Component, input, InputSignal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * The bubble that `libTooltip` shows. The directive creates it in an overlay; you do not place it
 * in a template yourself.
 *
 * The text goes through the `translate` pipe, so a translation key shows its translation and plain
 * text shows as given. It also follows a language change while the tooltip is open.
 */
@Component({
  selector: 'lib-tooltip',
  template: `{{ text() | translate }}`,
  styleUrls: ['./tooltip.component.scss'],
  host: {
    class: 'lib-tooltip',
    role: 'tooltip',
    '[attr.id]': 'tooltipId()',
  },
  imports: [TranslatePipe],
})
export class TooltipComponent {
  //#region Inputs
  /** The hint to show, as a translation key or plain text. Defaults to empty. */
  public readonly text: InputSignal<string> = input('');

  /** Id of the tooltip element, which the trigger points `aria-describedby` at. */
  public readonly tooltipId: InputSignal<string | undefined> = input<string>();
  //#endregion
}
