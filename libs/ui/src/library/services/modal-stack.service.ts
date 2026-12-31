import { afterNextRender, DestroyRef, inject, Injectable, Injector, signal, WritableSignal } from '@angular/core';

/** Class on `<body>` while any modal is open. */
const ACTIVE_CLASS = 'modal-active';

/**
 * The open modals, bottom to top, and where the focus goes as they open and close.
 *
 * Internal to `lib-modal`, so the layer's barrel leaves it out. Modals need shared state because
 * each one is independent: a dialog can open another it knows nothing about, and only the top one
 * may answer Escape.
 */
@Injectable({ providedIn: 'root' })
export class ModalStackService {
  //#region Variables
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  private readonly injector: Injector = inject(Injector);

  private readonly hosts: WritableSignal<readonly HTMLElement[]> = signal([]);

  /** What had the focus when each modal opened. Kept after closing: see `resolveReturnTarget`. */
  private readonly returnTargets: WeakMap<HTMLElement, HTMLElement> = new WeakMap<HTMLElement, HTMLElement>();

  private lastEvent?: Event;
  private topAtLastEvent?: HTMLElement;
  //#endregion

  //#region Public methods
  /** Position of `host` in the stack, `0` for the bottom one and `-1` when it is not open. Reads a signal. */
  public levelOf(host: HTMLElement): number {
    return this.hosts().indexOf(host);
  }

  /** Whether another modal is open over `host`. Reads a signal. */
  public isCovered(host: HTMLElement): boolean {
    const level: number = this.levelOf(host);
    return level >= 0 && level < this.hosts().length - 1;
  }

  /**
   * Whether `host` was on top when `event` started.
   *
   * Every open modal hears the same Escape. The first to close uncovers the next, which would then
   * see itself on top and close too, so all of them get the answer from before any closed.
   */
  public isTopFor(host: HTMLElement, event: Event): boolean {
    if (event !== this.lastEvent) {
      this.lastEvent = event;
      this.topAtLastEvent = this.hosts().at(-1);
    }
    return this.topAtLastEvent === host;
  }

  /** Puts `host` on top and moves the focus into it. */
  public open(host: HTMLElement): void {
    const document: Document = host.ownerDocument;

    const returnTarget: HTMLElement | undefined = this.resolveReturnTarget(<HTMLElement | null>document.activeElement);
    if (returnTarget) {
      this.returnTargets.set(host, returnTarget);
    } else {
      this.returnTargets.delete(host);
    }

    this.hosts.update((hosts: readonly HTMLElement[]) => [...hosts, host]);
    document.body.classList.add(ACTIVE_CLASS);

    // After the render, because a closed modal is `visibility: hidden` and cannot take the focus.
    afterNextRender(
      () => {
        if (this.hosts().at(-1) === host) {
          this.focusInside(host);
        }
      },
      { injector: this.injector },
    );
  }

  /** Takes `host` out of the stack and gives the focus back. Does nothing when it is not open. */
  public close(host: HTMLElement): void {
    if (!this.hosts().includes(host)) {
      return;
    }

    const document: Document = host.ownerDocument;

    this.hosts.update((hosts: readonly HTMLElement[]) => hosts.filter((other: HTMLElement) => other !== host));
    if (this.hosts().length === 0) {
      document.body.classList.remove(ACTIVE_CLASS);
    }

    // The whole application is going away with the modal open. No render will follow, and asking for
    // one from a destroyed injector throws.
    if (this.destroyRef.destroyed) {
      return;
    }

    // After the render, because the modal below is still `inert` and cannot take the focus.
    afterNextRender(() => this.returnFocus(host), { injector: this.injector });
  }
  //#endregion

  //#region Private methods
  private focusInside(host: HTMLElement): void {
    const document: Document = host.ownerDocument;
    if (host.contains(document.activeElement)) {
      return;
    }

    host.querySelector<HTMLElement>('[autofocus]')?.focus();
    if (!host.contains(document.activeElement)) {
      // The dialog itself rather than its first button, which is the close icon.
      host.querySelector<HTMLElement>('[role="dialog"]')?.focus();
    }
  }

  private returnFocus(host: HTMLElement): void {
    const document: Document = host.ownerDocument;
    const active: Element | null = document.activeElement;

    // Whoever closed the modal may have moved the focus already, and knows better.
    const isFocusLost: boolean = !active || active === document.body || this.closedModalOf(active) !== undefined;
    if (!isFocusLost) {
      return;
    }

    this.resolveReturnTarget(this.returnTargets.get(host))?.focus();

    // The opener can be gone or disabled. The focus must not fall behind a modal that is still open.
    const top: HTMLElement | undefined = this.hosts().at(-1);
    if (top) {
      this.focusInside(top);
    }
  }

  /**
   * Where the focus really goes back to. An element inside a modal that has closed cannot take it,
   * so the answer is wherever that modal would return it to. That happens when one modal replaces
   * another, or when two close together.
   */
  private resolveReturnTarget(target: HTMLElement | null | undefined): HTMLElement | undefined {
    const visited: Set<HTMLElement> = new Set<HTMLElement>();
    let current: HTMLElement | undefined = target ?? undefined;
    let closedModal: HTMLElement | undefined = current && this.closedModalOf(current);

    while (closedModal) {
      if (visited.has(closedModal)) {
        return undefined;
      }
      visited.add(closedModal);
      current = this.returnTargets.get(closedModal);
      closedModal = current && this.closedModalOf(current);
    }

    return current;
  }

  private closedModalOf(element: Element): HTMLElement | undefined {
    const modal: HTMLElement | null = element.closest<HTMLElement>('lib-modal');
    return modal && !this.hosts().includes(modal) ? modal : undefined;
  }
  //#endregion
}
