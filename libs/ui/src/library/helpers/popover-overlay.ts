import { ConnectedPosition } from '@angular/cdk/overlay';

/** The gap, in px, when `--popover-offset` is unset or not a length this helper can read. */
export const DEFAULT_POPOVER_OFFSET = 4;

/**
 * The class every popover overlay pane carries. The global stylesheet uses it to stack the overlay
 * at `--z-popover`.
 */
export const POPOVER_PANE_CLASS = 'lib-popover-pane';

/**
 * Reads `--popover-offset` where the trigger sits, so a theme can set it on `:root` or on any
 * ancestor of the trigger. Takes `px` and `rem`; anything else gives {@link DEFAULT_POPOVER_OFFSET}.
 */
export function readPopoverOffset(origin: Element | null | undefined): number {
  if (typeof Element === 'undefined' || !(origin instanceof Element)) {
    return DEFAULT_POPOVER_OFFSET;
  }
  const raw: string = getComputedStyle(origin).getPropertyValue('--popover-offset').trim();
  const match: RegExpMatchArray | null = /^(-?\d*\.?\d+)(px|rem)$/.exec(raw);
  if (!match) {
    return raw === '0' ? 0 : DEFAULT_POPOVER_OFFSET;
  }
  const value = Number(match[1]);
  if (match[2] === 'px') {
    return value;
  }
  const rootSize: number = Number.parseFloat(getComputedStyle(origin.ownerDocument.documentElement).fontSize) || 16;
  return value * rootSize;
}

/**
 * Opens a gap of `offset` px between the trigger and the surface: down for a surface below the
 * trigger, up for one above it. A position that overlaps the trigger is left as it is.
 */
export function withPopoverOffset(positions: readonly ConnectedPosition[], offset: number): ConnectedPosition[] {
  return positions.map((position: ConnectedPosition) => {
    if (position.originY === 'bottom' && position.overlayY === 'top') {
      return { ...position, offsetY: offset };
    }
    if (position.originY === 'top' && position.overlayY === 'bottom') {
      return { ...position, offsetY: -offset };
    }
    return position;
  });
}
