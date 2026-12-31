import { InteractivityChecker } from '@angular/cdk/a11y';
import {
  ApplicationRef,
  Component,
  ComponentRef,
  provideZonelessChangeDetection,
  Signal,
  signal,
  viewChild,
  WritableSignal,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createApplication } from '@angular/platform-browser';
import { ModalComponent } from './modal.component';

/**
 * A consumer in the shape every filter panel has: a submit button projected into the modal's
 * footer. framework-button-filters is exactly this, and its Confirm button is the one that reloaded
 * the page.
 */
@Component({
  imports: [ModalComponent],
  template: `
    <lib-modal>
      <div footer>
        <button type="submit">Confirm</button>
      </div>
    </lib-modal>
  `,
})
class SubmitButtonHostComponent {}

describe(ModalComponent.name, () => {
  let fixture: ComponentFixture<SubmitButtonHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubmitButtonHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SubmitButtonHostComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('should move its host to the body', () => {
    const host: HTMLElement | null = document.body.querySelector(':scope > lib-modal');

    expect(host).not.toBeNull();
  });

  /**
   * The modal's content sits in a native <form>, and nothing in this component handles its submit.
   * While the host stayed where it was declared, that did not matter: the submit bubbled through the
   * consumer, and the FormGroupDirective its [formGroup] binding puts there cancelled it. Once the
   * host moved to <body> the event stopped passing through the consumer at all, nothing cancelled
   * it, and the browser ran the native submission -- a GET to the current URL, which reloads the
   * whole application a moment after the button's own click handler has done its work.
   *
   * A modal is never meant to submit natively, so the form refuses to wherever the host lives.
   */
  it('should not let a submit button inside it submit the page', () => {
    const button: HTMLButtonElement | null = document.body.querySelector('lib-modal button[type="submit"]');
    let submitEvent: Event | undefined;
    const recordSubmit: (event: Event) => void = (event: Event) => (submitEvent = event);
    document.addEventListener('submit', recordSubmit);

    try {
      button?.click();
    } finally {
      document.removeEventListener('submit', recordSubmit);
    }

    expect(submitEvent).toBeDefined();
    expect(submitEvent?.defaultPrevented).toBe(true);
  });
});

@Component({
  imports: [ModalComponent],
  template: `<lib-modal closeButtonText="Fechar" title="Details"></lib-modal>`,
})
class TitledModalHostComponent {}

describe(`${ModalComponent.name} header`, () => {
  it('names its close button with the close button text', async () => {
    await TestBed.configureTestingModule({ imports: [TitledModalHostComponent] }).compileComponents();
    const fixture: ComponentFixture<TitledModalHostComponent> = TestBed.createComponent(TitledModalHostComponent);
    await fixture.whenStable();

    const close: HTMLButtonElement | null = document.body.querySelector('lib-modal .modal-close');

    expect(close?.getAttribute('aria-label')).toBe('Fechar');
    fixture.destroy();
  });
});

@Component({
  imports: [ModalComponent],
  template: `
    <button class="opener" type="button" (click)="first.toggleModal()">Open first</button>

    <!-- Declared before the first one on purpose: opening order decides which is on top. -->
    @if (hasSecond()) {
      <lib-modal #second class="second">
        <p body>Delete the record?</p>
      </lib-modal>
    }

    <lib-modal #first class="first" title="Edit record">
      <div body>
        <button class="open-second" type="button" (click)="openSecond()">Delete</button>
      </div>
      <button footer class="last" type="button">Save</button>
    </lib-modal>

    <lib-modal #autofocused class="autofocused" title="Rename">
      <input body />
    </lib-modal>
  `,
})
class DialogsHostComponent {
  public readonly autofocused: Signal<ModalComponent> = viewChild.required<ModalComponent>('autofocused');
  public readonly first: Signal<ModalComponent> = viewChild.required<ModalComponent>('first');
  public readonly hasSecond: WritableSignal<boolean> = signal(true);
  public readonly second: Signal<ModalComponent | undefined> = viewChild<ModalComponent>('second');

  protected openSecond(): void {
    this.second()?.toggleModal();
  }
}

describe(`${ModalComponent.name} as a dialog`, () => {
  let fixture: ComponentFixture<DialogsHostComponent>;
  let host: DialogsHostComponent;

  function element<T extends HTMLElement = HTMLElement>(selector: string): T {
    return <T>document.querySelector(selector);
  }

  function dialog(modal: string): HTMLElement {
    return element(`lib-modal.${modal} [role="dialog"]`);
  }

  function labelOf(modal: string): string | undefined {
    const id: string | null = dialog(modal).getAttribute('aria-labelledby');
    return id ? document.getElementById(id)?.textContent?.trim() : undefined;
  }

  async function click(selector: string): Promise<void> {
    // A real click focuses the button first; jsdom's does not.
    element(selector).focus();
    element(selector).click();
    await fixture.whenStable();
  }

  async function press(key: string): Promise<void> {
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    await fixture.whenStable();
  }

  async function clickBackdrop(modal: string): Promise<void> {
    const overlay: HTMLElement = element(`lib-modal.${modal} .modal-overlay`);
    overlay.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    overlay.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [DialogsHostComponent],
      providers: [
        // jsdom lays nothing out, so the CDK would find every element invisible.
        {
          provide: InteractivityChecker,
          useValue: {
            isFocusable: (target: HTMLElement) => target.matches('button, input, [tabindex]'),
            isTabbable: (target: HTMLElement) => target.tabIndex >= 0,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(DialogsHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('is a modal dialog named by its title', () => {
    expect(dialog('first').getAttribute('aria-modal')).toBe('true');
    expect(labelOf('first')).toBe('Edit record');
  });

  it('is named by its body when it has no title', () => {
    expect(labelOf('second')).toBe('Delete the record?');
  });

  it('takes the focus when it opens and gives it back when it closes', async () => {
    await click('.opener');
    expect(document.activeElement).toBe(dialog('first'));

    await press('Escape');
    expect(host.first().isOpen()).toBe(false);
    expect(document.activeElement).toBe(element('.opener'));
  });

  it('focuses the element with autofocus', async () => {
    // Set here because lint keeps the attribute out of this package's templates.
    element('lib-modal.autofocused input').setAttribute('autofocus', '');
    host.autofocused().toggleModal();
    await fixture.whenStable();

    expect(document.activeElement).toBe(element('lib-modal.autofocused input'));
  });

  it('leaves the focus alone when closing it moved the focus elsewhere', async () => {
    await click('.opener');
    host.first().closed.subscribe(() => {
      element('.opener').blur();
      element('lib-modal.first').after(document.createElement('input'));
      (<HTMLElement>element('lib-modal.first').nextElementSibling).focus();
    });

    await press('Escape');

    expect(document.activeElement?.tagName).toBe('INPUT');
    document.activeElement?.remove();
  });

  it('keeps the focus inside while it is open', async () => {
    const anchors: () => HTMLElement[] = () =>
      Array.from(document.querySelectorAll<HTMLElement>('lib-modal.first .cdk-focus-trap-anchor'));
    expect(anchors().map((anchor: HTMLElement) => anchor.tabIndex)).toEqual([-1, -1]);

    await click('.opener');
    expect(anchors().map((anchor: HTMLElement) => anchor.tabIndex)).toEqual([0, 0]);

    // The browser moves to an anchor when Tab goes past either end of the dialog.
    anchors()[1].focus();
    expect(document.activeElement).toBe(element('lib-modal.first .modal-close'));
    anchors()[0].focus();
    expect(document.activeElement).toBe(element('lib-modal.first .last'));
  });

  it('opens a second dialog over the first', async () => {
    await click('.opener');
    await click('.open-second');

    expect(host.first().isOpen()).toBe(true);
    expect(host.second()?.isOpen()).toBe(true);
    expect(document.activeElement).toBe(dialog('second'));
    expect(element('lib-modal.first').hasAttribute('inert')).toBe(true);
    expect(element('lib-modal.second').hasAttribute('inert')).toBe(false);
    expect(element('lib-modal.first').style.zIndex).toBe('');
    expect(element('lib-modal.second').style.zIndex).toBe('calc(var(--z-modal) + 1)');
  });

  it('closes one dialog at a time with Escape and returns the focus step by step', async () => {
    await click('.opener');
    await click('.open-second');

    await press('Escape');
    expect(host.second()?.isOpen()).toBe(false);
    expect(host.first().isOpen()).toBe(true);
    expect(document.body.classList).toContain('modal-active');
    expect(element('lib-modal.first').hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(element('.open-second'));

    await press('Escape');
    expect(host.first().isOpen()).toBe(false);
    expect(document.body.classList).not.toContain('modal-active');
    expect(document.activeElement).toBe(element('.opener'));
  });

  it('closes only the dialog whose backdrop is clicked', async () => {
    await click('.opener');
    await click('.open-second');

    await clickBackdrop('second');

    expect(host.second()?.isOpen()).toBe(false);
    expect(host.first().isOpen()).toBe(true);
  });

  it('returns the focus to the first opener when both dialogs close together', async () => {
    await click('.opener');
    await click('.open-second');

    host.second()?.closeModal();
    host.first().closeModal();
    await fixture.whenStable();

    expect(document.activeElement).toBe(element('.opener'));
  });

  it('returns the focus to the first opener when one dialog replaces the other', async () => {
    await click('.opener');

    host.first().closeModal();
    host.second()?.toggleModal();
    await fixture.whenStable();
    expect(document.activeElement).toBe(dialog('second'));

    await press('Escape');
    expect(document.activeElement).toBe(element('.opener'));
  });

  it('releases the page and the dialog below when it is destroyed while open', async () => {
    await click('.opener');
    await click('.open-second');

    host.hasSecond.set(false);
    await fixture.whenStable();
    expect(element('lib-modal.first').hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(element('.open-second'));

    fixture.destroy();
    expect(document.body.classList).not.toContain('modal-active');
  });
});

describe(`${ModalComponent.name} in an application that is destroyed`, () => {
  // TestBed destroys the views before the injector. An application does the opposite, so the modal
  // closes when nothing can be scheduled any more.
  it('closes without an error and releases the page', async () => {
    const application: ApplicationRef = await createApplication({ providers: [provideZonelessChangeDetection()] });
    const modal: ComponentRef<ModalComponent> = application.bootstrap(ModalComponent, document.createElement('div'));
    modal.instance.toggleModal();
    await application.whenStable();
    expect(document.body.classList).toContain('modal-active');

    expect(() => application.destroy()).not.toThrow();

    expect(document.body.classList).not.toContain('modal-active');
  });
});

describe(`${ModalComponent.name} body`, () => {
  const originalResizeObserver: typeof ResizeObserver = global.ResizeObserver;

  afterEach(() => {
    global.ResizeObserver = originalResizeObserver;
  });

  it('can be focused, to scroll it with the keyboard, only while its content overflows', async () => {
    let onResize: () => void = () => undefined;
    const observer = { disconnect: jest.fn(), observe: jest.fn(), unobserve: jest.fn() };
    global.ResizeObserver = <typeof ResizeObserver>(<unknown>jest.fn((callback: () => void) => {
      onResize = callback;
      return observer;
    }));
    const fixture: ComponentFixture<ModalComponent> = TestBed.createComponent(ModalComponent);
    await fixture.whenStable();
    const body: HTMLElement = <HTMLElement>document.body.querySelector('.modal-body');

    fixture.componentInstance.toggleModal();
    await fixture.whenStable();
    expect(body.hasAttribute('tabindex')).toBe(false);

    jest.spyOn(body, 'scrollHeight', 'get').mockReturnValue(900);
    jest.spyOn(body, 'clientHeight', 'get').mockReturnValue(300);
    onResize();
    await fixture.whenStable();
    expect(body.getAttribute('tabindex')).toBe('0');

    fixture.componentInstance.closeModal();
    await fixture.whenStable();
    expect(observer.disconnect).toHaveBeenCalled();
    fixture.destroy();
  });
});
