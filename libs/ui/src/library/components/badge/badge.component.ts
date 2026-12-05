import { Component, input, InputSignal } from '@angular/core';

/** What the status means, which decides the badge colour. */
export type BadgeIntent = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

/**
 * A small coloured label for a status, such as "Active" or "Pending", in a grid cell or a details
 * view. The text is the projected content.
 *
 * The badge is not interactive. Its text carries the meaning; the colour, icon and dot only
 * support it, so a colour-blind reader loses nothing.
 */
@Component({
  selector: 'lib-badge',
  templateUrl: './badge.component.html',
  styleUrls: ['./badge.component.scss'],
  host: {
    class: 'lib-badge',
    '[class]': "'intent-' + intent()",
    '[class.has-dot]': 'dot()',
  },
})
export class BadgeComponent {
  //#region Inputs
  /** What the status means. Governs the fill and text colour. Defaults to `neutral`. */
  public readonly intent: InputSignal<BadgeIntent> = input<BadgeIntent>('neutral');

  /** Font Awesome classes for a leading icon, e.g. `fa-solid fa-check`. The icon is hidden from screen readers. */
  public readonly icon: InputSignal<string | undefined> = input<string>();

  /** Shows a small dot in the intent colour before the text. Defaults to `false`. */
  public readonly dot: InputSignal<boolean> = input(false);
  //#endregion
}
