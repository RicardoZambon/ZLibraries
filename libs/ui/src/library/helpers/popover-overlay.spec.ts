import { ConnectedPosition } from '@angular/cdk/overlay';
import { DEFAULT_POPOVER_OFFSET, readPopoverOffset, withPopoverOffset } from './popover-overlay';

describe('popover overlay helpers', () => {
  describe(readPopoverOffset.name, () => {
    let origin: HTMLElement;

    beforeEach(() => {
      origin = document.createElement('button');
      document.body.appendChild(origin);
    });

    afterEach(() => {
      origin.remove();
      document.documentElement.style.removeProperty('--popover-offset');
      document.documentElement.style.removeProperty('font-size');
    });

    it('falls back to 4px with no origin or no token', () => {
      expect(readPopoverOffset(undefined)).toBe(DEFAULT_POPOVER_OFFSET);
      expect(readPopoverOffset(origin)).toBe(DEFAULT_POPOVER_OFFSET);
    });

    it('reads px as it is', () => {
      origin.style.setProperty('--popover-offset', '6px');
      expect(readPopoverOffset(origin)).toBe(6);
    });

    it('reads rem against the root font size', () => {
      document.documentElement.style.fontSize = '20px';
      origin.style.setProperty('--popover-offset', '0.5rem');
      expect(readPopoverOffset(origin)).toBe(10);
    });

    it('reads 0 as no gap', () => {
      origin.style.setProperty('--popover-offset', '0');
      expect(readPopoverOffset(origin)).toBe(0);
    });

    it('falls back to 4px for a value it cannot turn into pixels', () => {
      origin.style.setProperty('--popover-offset', 'calc(1rem + 2px)');
      expect(readPopoverOffset(origin)).toBe(DEFAULT_POPOVER_OFFSET);
    });
  });

  describe(withPopoverOffset.name, () => {
    it('moves a surface below the trigger down and one above it up, and leaves an overlapping one', () => {
      const positions: ConnectedPosition[] = [
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
        { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
        { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'top' },
      ];

      expect(withPopoverOffset(positions, 6).map((position: ConnectedPosition) => position.offsetY)).toEqual([
        6,
        -6,
        undefined,
      ]);
      expect(positions[0].offsetY).toBeUndefined();
    });
  });
});
