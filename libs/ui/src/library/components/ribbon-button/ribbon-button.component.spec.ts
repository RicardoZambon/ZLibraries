import { signal } from '@angular/core';
import { RibbonButtonComponent } from './ribbon-button.component';
import { IRibbonButtonOption } from '../../models/ribbon-button-option';

describe('RibbonButtonComponent', () => {
  let component: RibbonButtonComponent;
  let overlayRef: { attach: jest.Mock; detach: jest.Mock; dispose: jest.Mock };
  let createOverlay: jest.Mock;

  beforeEach(() => {
    component = Object.create(RibbonButtonComponent.prototype);
    component.color = signal('text-primary-500');
    component.defaultOption = signal(-1);
    component.disabled = signal(false);
    component.icon = signal('fa-save');
    component.iconSize = signal('large');
    component.label = signal('Test');
    component.loading = signal(false);
    component.options = signal([]);
    component.tooltip = signal('');
    component.action = { emit: jest.fn() } as any;
    (component as any).showDropdown = signal(false);
    (component as any).clickedOutside = false;
    (component as any).status = signal(null);

    // The options list is rendered through a CDK overlay so it is not cut off by an ancestor that
    // clips -- lib-data-grid does. Stubbed rather than instantiated: what these tests are about is
    // when the list opens and closes, not where the CDK decides to put it.
    overlayRef = { attach: jest.fn(), detach: jest.fn(), dispose: jest.fn() };
    createOverlay = jest.fn().mockReturnValue(overlayRef);

    // View queries are signals too, and Object.create() runs no field initialiser.
    (component as any).buttonContainer = signal({ nativeElement: document.createElement('div') });
    (component as any).optionsDropdown = signal({});
    (component as any).overlay = {
      create: createOverlay,
      scrollStrategies: { reposition: jest.fn() },
    };
    (component as any).positionBuilder = {
      flexibleConnectedTo: jest.fn().mockReturnValue({ withPositions: jest.fn().mockReturnThis() }),
    };
    (component as any).viewContainerRef = {};
  });

  describe('onButtonClicked', () => {
    it('should emit action with no value when there are no options', () => {
      (component as any).onButtonClicked();

      // output() has no no-argument overload, so 'no option chosen' is an explicit undefined.
      expect(component.action.emit).toHaveBeenCalledWith(undefined);
    });

    it('should toggle dropdown when there are options but no default option', () => {
      component.options = signal([
        { id: 'opt-1', label: 'Option 1' },
        { id: 'opt-2', label: 'Option 2' },
      ]);

      (component as any).onButtonClicked();

      expect((component as any).showDropdown()).toBe(true);
      expect(component.action.emit).not.toHaveBeenCalled();
    });

    it('should close dropdown and emit default option when defaultOption is set', () => {
      component.options = signal([
        { id: 'save', label: 'Save' },
        { id: 'save-and-close', label: 'Save & Close' },
      ]);
      component.defaultOption = signal(0);
      (component as any).showDropdown = signal(true);

      (component as any).onButtonClicked();

      expect((component as any).showDropdown()).toBe(false);
      expect(component.action.emit).toHaveBeenCalledWith('save');
    });

    it('should close dropdown before emitting when default option is used (dropdown was open)', () => {
      component.options = signal([
        { id: 'save', label: 'Save' },
        { id: 'save-and-close', label: 'Save & Close' },
      ]);
      component.defaultOption = signal(0);
      (component as any).showDropdown = signal(true);

      let dropdownStateWhenEmitted: boolean | undefined;
      (component.action.emit as jest.Mock).mockImplementation(() => {
        dropdownStateWhenEmitted = (component as any).showDropdown();
      });

      (component as any).onButtonClicked();

      expect(dropdownStateWhenEmitted).toBe(false);
    });
  });

  describe('onOptionClicked', () => {
    it('should close dropdown and emit the selected option id', () => {
      (component as any).showDropdown = signal(true);
      const option: IRibbonButtonOption = { id: 'save-and-new', label: 'Save & New' };

      (component as any).onOptionClicked(option);

      expect((component as any).showDropdown()).toBe(false);
      expect(component.action.emit).toHaveBeenCalledWith('save-and-new');
    });
  });

  describe('onShowHideDropdown', () => {
    it('should toggle showDropdown from false to true', () => {
      (component as any).showDropdown = signal(false);

      (component as any).onShowHideDropdown();

      expect((component as any).showDropdown()).toBe(true);
    });

    it('should toggle showDropdown from true to false', () => {
      (component as any).showDropdown = signal(true);

      (component as any).onShowHideDropdown();

      expect((component as any).showDropdown()).toBe(false);
    });
  });

  describe('finishLoading', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should set loading to false and status to the given value', () => {
      component.loading = signal(true);

      component.finishLoading('success');

      expect(component.loading()).toBe(false);
      expect((component as any).status()).toBe('success');
    });

    it('should reset status to null after 1 second', () => {
      component.finishLoading('warning');

      expect((component as any).status()).toBe('warning');

      jest.advanceTimersByTime(1000);

      expect((component as any).status()).toBeNull();
    });
  });

  describe('startLoading', () => {
    it('should set loading to true', () => {
      component.loading = signal(false);

      component.startLoading();

      expect(component.loading()).toBe(true);
    });
  });

  describe('tooltip', () => {
    it('should expose an empty tooltip by default', () => {
      expect(component.tooltip()).toBe('');
    });
  });

  describe('buttonIcon', () => {
    it('should return success icon when status is success', () => {
      (component as any).status = signal('success');
      expect((component as any).buttonIcon).toBe('fa-check');
    });

    it('should return failure icon when status is failure', () => {
      (component as any).status = signal('failure');
      expect((component as any).buttonIcon).toBe('fa-times');
    });

    it('should return warning icon when status is warning', () => {
      (component as any).status = signal('warning');
      expect((component as any).buttonIcon).toBe('fa-exclamation');
    });

    it('should return configured icon when no status', () => {
      (component as any).status = signal(null);
      component.icon = signal('fa-edit');
      expect((component as any).buttonIcon).toBe('fa-edit');
    });

    it('should return empty string when no status and no icon', () => {
      (component as any).status = signal(null);
      component.icon = signal(undefined);
      expect((component as any).buttonIcon).toBe('');
    });
  });

  describe('isButtonDisabled', () => {
    it('should be disabled when disabled input is true', () => {
      component.disabled = signal(true);
      expect((component as any).isButtonDisabled).toBe(true);
    });

    it('should be disabled when loading is true', () => {
      component.loading = signal(true);
      expect((component as any).isButtonDisabled).toBe(true);
    });

    it('should be disabled when all options are not visible', () => {
      component.options = signal([
        { id: 'opt-1', label: 'Option 1', isVisible: false },
        { id: 'opt-2', label: 'Option 2', isVisible: false },
      ]);
      expect((component as any).isButtonDisabled).toBe(true);
    });

    it('should not be disabled when at least one option is visible', () => {
      component.options = signal([
        { id: 'opt-1', label: 'Option 1', isVisible: false },
        { id: 'opt-2', label: 'Option 2', isVisible: true },
      ]);
      expect((component as any).isButtonDisabled).toBe(false);
    });
  });

  /**
   * The list lives in an overlay attached to the document, not in this button's subtree, because
   * lib-data-grid is `overflow: hidden` and its buttons bar is its first child -- so the export
   * button's options were cut off by the grid they opened into. What matters here is that exactly
   * one overlay exists while the list is open and none once it is not: a leaked overlay is a menu
   * left floating over the page.
   */
  describe('the options overlay', () => {
    beforeEach(() => {
      component.options = signal([
        { id: 'opt-1', label: 'Option 1' },
        { id: 'opt-2', label: 'Option 2' },
      ]);
    });

    it('creates one overlay when the list opens', () => {
      (component as any).onShowHideDropdown();

      expect(createOverlay).toHaveBeenCalledTimes(1);
      expect(overlayRef.attach).toHaveBeenCalledTimes(1);
      expect(overlayRef.dispose).not.toHaveBeenCalled();
    });

    it('marks the pane as a popover and opens it --popover-offset away from the button', () => {
      const container: HTMLElement = document.createElement('div');
      container.style.setProperty('--popover-offset', '6px');
      document.body.appendChild(container);
      (component as any).buttonContainer = signal({ nativeElement: container });
      const withPositions: jest.Mock = jest.fn().mockReturnThis();
      (component as any).positionBuilder = { flexibleConnectedTo: jest.fn().mockReturnValue({ withPositions }) };

      (component as any).onShowHideDropdown();
      container.remove();

      expect(createOverlay.mock.calls[0][0].panelClass).toBe('lib-popover-pane');
      expect(withPositions.mock.calls[0][0].map((position: { offsetY?: number }) => position.offsetY)).toEqual([
        6, 6, -6, -6,
      ]);
    });

    it('disposes of it when the list closes', () => {
      (component as any).onShowHideDropdown();
      (component as any).onShowHideDropdown();

      expect(overlayRef.detach).toHaveBeenCalledTimes(1);
      expect(overlayRef.dispose).toHaveBeenCalledTimes(1);
      expect((component as any).showDropdown()).toBe(false);
    });

    it('disposes of it when an option is chosen', () => {
      (component as any).onShowHideDropdown();
      (component as any).onOptionClicked(component.options()[1]);

      expect(overlayRef.dispose).toHaveBeenCalledTimes(1);
      expect(component.action.emit).toHaveBeenCalledWith('opt-2');
    });

    it('disposes of it when the button is destroyed with the list open', () => {
      (component as any).onShowHideDropdown();
      component.ngOnDestroy();

      expect(overlayRef.dispose).toHaveBeenCalledTimes(1);
    });

    it('does not open a second overlay on top of the first', () => {
      (component as any).onShowHideDropdown();
      (component as any).openDropdown();

      expect(overlayRef.dispose).toHaveBeenCalledTimes(1);
      expect(createOverlay).toHaveBeenCalledTimes(2);
    });

    it('stays closed when there is no list to show', () => {
      // The query resolves to nothing: a signal that answers undefined, not an absent signal.
      (component as any).optionsDropdown = signal(undefined);

      (component as any).onShowHideDropdown();

      expect(createOverlay).not.toHaveBeenCalled();
      expect((component as any).showDropdown()).toBe(false);
    });
  });

  // Compact mode hides the label, so the visible text stops being the accessible name. These
  // cover the getter the template binds to; whether the label is hidden is decided by a
  // container query, which jsdom does not evaluate.
  describe('accessibleName', () => {
    it('should use the label when there is one', () => {
      component.label = signal('Save');

      expect((component as any).accessibleName).toBe('Save');
    });

    it('should fall back to the tooltip when the label is empty', () => {
      component.label = signal('');
      component.tooltip = signal('Save the record');

      expect((component as any).accessibleName).toBe('Save the record');
    });

    it('should be empty when there is neither', () => {
      component.label = signal('');
      component.tooltip = signal('');

      expect((component as any).accessibleName).toBe('');
    });
  });

  // The chevron borrows the button's name. It can only borrow it by reference when there is a
  // label element with text in it: pointing `aria-labelledby` at an empty span names the control
  // nothing at all, and that is worse than leaving it unnamed, because it suppresses the
  // fallback a screen reader would otherwise use.
  describe('the dropdown chevron name', () => {
    it('should point at the label element when there is a label', () => {
      component.label = signal('Export');
      component.tooltip = signal('');

      expect((component as any).chevronLabelledBy).toBe((component as any).labelId);
      expect((component as any).chevronAriaLabel).toBeNull();
    });

    it('should use the tooltip when there is no label to point at', () => {
      component.label = signal('');
      component.tooltip = signal('Export options');

      expect((component as any).chevronLabelledBy).toBeNull();
      expect((component as any).chevronAriaLabel).toBe('Export options');
    });

    it('should name it nothing when there is neither', () => {
      component.label = signal('');
      component.tooltip = signal('');

      expect((component as any).chevronLabelledBy).toBeNull();
      expect((component as any).chevronAriaLabel).toBeNull();
    });
  });
});
