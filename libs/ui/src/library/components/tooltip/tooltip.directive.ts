import { ConnectedPosition, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  ComponentRef,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  InputSignal,
  Renderer2,
  ViewContainerRef,
} from '@angular/core';
import { TooltipComponent } from './tooltip.component';

/** Side of the trigger the tooltip prefers. `start` and `end` follow the text direction. */
export type TooltipPosition = 'top' | 'bottom' | 'start' | 'end';

/** Gap between the trigger and the tooltip, in pixels. */
const OFFSET = 6;

/** How long the tooltip waits before it hides, so the pointer can cross the gap onto it. */
const HIDE_GRACE_MS = 100;

/** How long a finger must stay down before the tooltip shows. */
const LONG_PRESS_MS = 500;

/** How long the tooltip stays after a long press ends. */
const TOUCH_LINGER_MS = 1500;

/** Mouse events a browser emulates after a touch arrive within this window and are ignored. */
const EMULATED_MOUSE_WINDOW_MS = 800;

/** Elements that take focus, used to find the control inside a wrapper. */
const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Hides the tooltip on screen, if any. Only one shows at a time: hovering one control while another has
 * keyboard focus would otherwise stack two hints over each other.
 */
let hideOpenTooltip: (() => void) | undefined;

const ABOVE: ConnectedPosition = {
  originX: 'center',
  originY: 'top',
  overlayX: 'center',
  overlayY: 'bottom',
  offsetY: -OFFSET,
};
const BELOW: ConnectedPosition = {
  originX: 'center',
  originY: 'bottom',
  overlayX: 'center',
  overlayY: 'top',
  offsetY: OFFSET,
};
const BEFORE: ConnectedPosition = {
  originX: 'start',
  originY: 'center',
  overlayX: 'end',
  overlayY: 'center',
  offsetX: -OFFSET,
};
const AFTER: ConnectedPosition = {
  originX: 'end',
  originY: 'center',
  overlayX: 'start',
  overlayY: 'center',
  offsetX: OFFSET,
};

/** The preferred side first, then its opposite, then the other axis. */
const POSITIONS: Record<TooltipPosition, ConnectedPosition[]> = {
  top: [ABOVE, BELOW, AFTER, BEFORE],
  bottom: [BELOW, ABOVE, AFTER, BEFORE],
  start: [BEFORE, AFTER, ABOVE, BELOW],
  end: [AFTER, BEFORE, ABOVE, BELOW],
};

/**
 * Shows a short themed hint next to an element, on hover and on keyboard focus.
 *
 * Use it instead of the native `title` attribute. `title` shows late, cannot be styled or themed,
 * never shows on keyboard focus and does nothing on touch.
 *
 * The tooltip follows WCAG 1.4.13. Escape dismisses it. The pointer can move onto it without
 * closing it. It stays until the pointer and focus leave, or Escape is pressed. On touch, a long
 * press shows it, and it hides shortly after the finger lifts.
 *
 * While the tooltip is open the trigger's `aria-describedby` points at it. When the directive sits
 * on a wrapper such as `lib-button`, the first focusable element inside gets the attribute
 * instead. Any id already there is kept, and the attribute is restored when the tooltip hides. A tooltip
 * describes; it does not name. An icon-only button still needs its own accessible name.
 */
@Directive({
  selector: '[libTooltip]',
  host: {
    '(mouseenter)': 'onMouseEnter()',
    '(mouseleave)': 'onMouseLeave()',
    '(focusin)': 'onFocusIn()',
    '(focusout)': 'onFocusOut()',
    '(touchstart)': 'onTouchStart()',
    '(touchend)': 'onTouchEnd()',
    '(touchcancel)': 'onTouchEnd()',
  },
})
export class TooltipDirective {
  //#region Inputs
  /** The hint, as a translation key or plain text. An empty value shows no tooltip. */
  public readonly text: InputSignal<string | null | undefined> = input<string | null | undefined>('', {
    alias: 'libTooltip',
  });

  /**
   * Side of the trigger the tooltip prefers: `top`, `bottom`, `start` or `end`. It flips to another
   * side when there is no room. Defaults to `top`.
   */
  public readonly tooltipPosition: InputSignal<TooltipPosition> = input<TooltipPosition>('top');

  /** Stops the tooltip from showing, and hides it if it is open. Defaults to `false`. */
  public readonly tooltipDisabled: InputSignal<boolean> = input(false);

  /** Milliseconds between hover or focus and the tooltip showing. Defaults to `300`. */
  public readonly tooltipDelay: InputSignal<number> = input(300);
  //#endregion

  //#region Variables
  private static instances = 0;
  private readonly tooltipId: string = `lib-tooltip-${TooltipDirective.instances++}`;

  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly overlay: Overlay = inject(Overlay);
  private readonly renderer: Renderer2 = inject(Renderer2);
  private readonly viewContainerRef: ViewContainerRef = inject(ViewContainerRef);

  private overlayRef?: OverlayRef;
  private tooltipRef?: ComponentRef<TooltipComponent>;
  private removeListeners: Array<() => void> = [];
  private describedElement?: HTMLElement;
  private previousDescribedBy: string | null = null;

  private showTimer?: ReturnType<typeof setTimeout>;
  private hideTimer?: ReturnType<typeof setTimeout>;
  private lastTouch = 0;
  /** Hides this tooltip; also how another tooltip closes it, through `hideOpenTooltip`. */
  private readonly hideThis = (): void => this.hide();

  private isHostHovered = false;
  private isTooltipHovered = false;
  private isFocused = false;
  //#endregion

  //#region Constructor
  public constructor() {
    // Keep an open tooltip in step with its inputs.
    effect(() => {
      const text: string = this.text() ?? '';

      if (this.tooltipDisabled() || !text) {
        this.hide();
      } else {
        this.tooltipRef?.setInput('text', text);
      }
    });

    inject(DestroyRef).onDestroy(() => this.hide());
  }
  //#endregion

  //#region Event handlers
  protected onMouseEnter(): void {
    if (this.isEmulatedMouse()) {
      return;
    }

    this.isHostHovered = true;
    this.scheduleShow(this.tooltipDelay());
  }

  protected onMouseLeave(): void {
    this.isHostHovered = false;
    this.scheduleHideIfIdle();
  }

  protected onFocusIn(): void {
    if (this.isEmulatedMouse()) {
      return;
    }

    this.isFocused = true;
    this.scheduleShow(this.tooltipDelay());
  }

  protected onFocusOut(): void {
    this.isFocused = false;
    this.scheduleHideIfIdle();
  }

  protected onTouchStart(): void {
    this.lastTouch = Date.now();
    this.scheduleShow(LONG_PRESS_MS);
  }

  protected onTouchEnd(): void {
    this.lastTouch = Date.now();
    this.clearShowTimer();

    if (this.overlayRef) {
      this.clearHideTimer();
      this.hideTimer = setTimeout(() => this.hide(), TOUCH_LINGER_MS);
    }
  }
  //#endregion

  //#region Public methods
  /** Shows the tooltip now, without the delay. Does nothing when disabled or empty. */
  public show(): void {
    this.clearShowTimer();
    this.clearHideTimer();

    if (this.overlayRef || this.tooltipDisabled() || !this.text()) {
      return;
    }

    if (hideOpenTooltip && hideOpenTooltip !== this.hideThis) {
      hideOpenTooltip();
    }
    hideOpenTooltip = this.hideThis;

    const host: HTMLElement = this.host.nativeElement;

    this.overlayRef = this.overlay.create({
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(host)
        .withPositions(POSITIONS[this.tooltipPosition()])
        .withFlexibleDimensions(false)
        .withViewportMargin(8),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      panelClass: 'lib-tooltip-pane',
    });

    this.tooltipRef = this.overlayRef.attach(new ComponentPortal(TooltipComponent, this.viewContainerRef));
    this.tooltipRef.setInput('text', this.text());
    this.tooltipRef.setInput('tooltipId', this.tooltipId);

    const pane: HTMLElement = this.overlayRef.overlayElement;
    this.removeListeners = [
      this.renderer.listen(pane, 'mouseenter', () => {
        this.isTooltipHovered = true;
        this.clearHideTimer();
      }),
      this.renderer.listen(pane, 'mouseleave', () => {
        this.isTooltipHovered = false;
        this.scheduleHideIfIdle();
      }),
      // Captured on the window, before any document listener. When the tooltip belongs to the
      // focused control, the Escape is its own and stops there, so it does not also close the modal
      // around it. A tooltip shown by hover only closes and lets the Escape reach what has focus,
      // such as an open calendar.
      this.renderer.listen(
        'window',
        'keydown',
        (event: KeyboardEvent) => {
          if (event.key === 'Escape') {
            if (this.isFocused) {
              event.stopPropagation();
            }
            this.hide();
          }
        },
        { capture: true },
      ),
    ];

    this.describedElement = this.findDescribedElement();
    this.previousDescribedBy = this.describedElement.getAttribute('aria-describedby');
    const describedBy: string = [this.previousDescribedBy, this.tooltipId].filter(Boolean).join(' ');
    this.describedElement.setAttribute('aria-describedby', describedBy);
  }

  /** Hides the tooltip now and gives the trigger back its own `aria-describedby`. */
  public hide(): void {
    this.clearShowTimer();
    this.clearHideTimer();
    this.isTooltipHovered = false;

    if (!this.overlayRef) {
      return;
    }
    if (hideOpenTooltip === this.hideThis) {
      hideOpenTooltip = undefined;
    }

    this.removeListeners.forEach((remove: () => void) => remove());
    this.removeListeners = [];

    this.overlayRef.dispose();
    this.overlayRef = undefined;
    this.tooltipRef = undefined;

    if (this.previousDescribedBy) {
      this.describedElement?.setAttribute('aria-describedby', this.previousDescribedBy);
    } else {
      this.describedElement?.removeAttribute('aria-describedby');
    }
    this.describedElement = undefined;
    this.previousDescribedBy = null;
  }
  //#endregion

  //#region Private methods
  private scheduleShow(delay: number): void {
    this.clearHideTimer();

    if (this.overlayRef || this.showTimer || this.tooltipDisabled() || !this.text()) {
      return;
    }

    this.showTimer = setTimeout(() => this.show(), Math.max(0, delay));
  }

  /** Hides after a short grace, unless the pointer or focus is still on the trigger or the tooltip. */
  private scheduleHideIfIdle(): void {
    if (this.isHostHovered || this.isTooltipHovered || this.isFocused) {
      return;
    }

    this.clearShowTimer();
    this.clearHideTimer();

    if (this.overlayRef) {
      this.hideTimer = setTimeout(() => this.hide(), HIDE_GRACE_MS);
    }
  }

  /**
   * The element a screen reader announces on focus. On a wrapper such as `lib-button` that is the
   * native control inside it, not the wrapper itself.
   */
  private findDescribedElement(): HTMLElement {
    const host: HTMLElement = this.host.nativeElement;

    if (host.matches(FOCUSABLE)) {
      return host;
    }

    return host.querySelector<HTMLElement>(FOCUSABLE) ?? host;
  }

  private isEmulatedMouse(): boolean {
    return Date.now() - this.lastTouch < EMULATED_MOUSE_WINDOW_MS;
  }

  private clearShowTimer(): void {
    clearTimeout(this.showTimer);
    this.showTimer = undefined;
  }

  private clearHideTimer(): void {
    clearTimeout(this.hideTimer);
    this.hideTimer = undefined;
  }
  //#endregion
}
