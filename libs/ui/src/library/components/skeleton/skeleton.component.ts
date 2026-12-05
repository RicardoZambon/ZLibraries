import { Component, computed, input, InputSignal, Signal } from '@angular/core';

/** The outline a skeleton stands in for. */
export type SkeletonShape = 'text' | 'block' | 'circle';

/**
 * A pulsing placeholder shown while content loads.
 *
 * The skeleton is decorative and hidden from screen readers. Mark the container that is loading
 * with `aria-busy="true"` instead, and clear it when the content arrives.
 *
 * The pulse stops when the user asks for reduced motion.
 */
@Component({
  selector: 'lib-skeleton',
  templateUrl: './skeleton.component.html',
  styleUrls: ['./skeleton.component.scss'],
  host: {
    class: 'lib-skeleton',
    'aria-hidden': 'true',
    '[class.shape-text]': "shape() === 'text'",
    '[class.shape-block]': "shape() === 'block'",
    '[class.shape-circle]': "shape() === 'circle'",
    '[style.width]': 'width() ?? null',
    '[style.height]': "shape() === 'text' ? null : (height() ?? null)",
  },
})
export class SkeletonComponent {
  //#region Inputs
  /**
   * The outline to draw: `text` for lines of text, `block` for an image or a card, `circle` for an
   * avatar. Defaults to `text`.
   */
  public readonly shape: InputSignal<SkeletonShape> = input<SkeletonShape>('text');

  /**
   * Number of text lines. The last one is shorter when there is more than one, as a paragraph's
   * is. Only used by the `text` shape. Defaults to `1`.
   */
  public readonly lines: InputSignal<number> = input(1);

  /**
   * Width as a CSS length, e.g. `12rem` or `50%`. Defaults to the full width for `text` and
   * `block`, and to `2.5rem` for `circle`.
   */
  public readonly width: InputSignal<string | undefined> = input<string>();

  /**
   * Height as a CSS length. For `text` it is the thickness of each line, `0.625rem` by default.
   * For `block` it defaults to `4rem`; a `circle` is as tall as it is wide.
   */
  public readonly height: InputSignal<string | undefined> = input<string>();
  //#endregion

  //#region Properties
  /** One entry per text line, at least one. */
  protected readonly lineIndexes: Signal<number[]> = computed(() =>
    Array.from({ length: Math.max(1, Math.floor(this.lines() || 1)) }, (_: unknown, index: number) => index),
  );
  //#endregion
}
