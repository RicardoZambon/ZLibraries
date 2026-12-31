import { CdkTrapFocus } from '@angular/cdk/a11y';
import {
  Component,
  computed,
  effect,
  EffectCleanupRegisterFn,
  ElementRef,
  HostListener,
  inject,
  input,
  InputSignal,
  model,
  ModelSignal,
  OnInit,
  output,
  OutputEmitterRef,
  Signal,
  signal,
  viewChild,
  WritableSignal,
} from '@angular/core';
import { IModal, ModalSize } from '../../models';
import { ModalStackService } from '../../services/modal-stack.service';
import { BaseComponent } from '../base.component';
import { ButtonComponent } from '../button/button.component';

/** Numbers each modal, so the ids its `aria-labelledby` points at are unique. */
let nextId = 0;

/**
 * A modal dialog with a header, a body and a footer. Project content with the `body` and `footer`
 * attributes, and open or close it through `toggleModal()` from a template reference or a view
 * query. The dialog is moved to `<body>` so it always renders above the rest of the app. It keeps the
 * focus while open and gives it back on close, and a modal opened over another one covers it.
 */
@Component({
  selector: 'lib-modal',
  templateUrl: './modal.component.html',
  styleUrls: ['./modal.component.scss'],
  host: {
    title: '', // This is to ensure that the title input does not conflict with the native HTML title attribute.
    '[attr.inert]': 'isCovered() ? "" : null',
    '[class.show]': 'isOpen()',
    '[style.z-index]': 'zIndex()',
  },
  imports: [ButtonComponent, CdkTrapFocus],
})
export class ModalComponent extends BaseComponent implements IModal, OnInit {
  //#region ViewChilds, Inputs, Outputs
  /** Text of the footer's close button, shown as given. Defaults to `Close`. */
  public readonly closeButtonText: ModelSignal<string> = model('Close');
  /**
   * When `true`, a click on the backdrop outside the dialog closes it. Escape and the close
   * buttons work either way. Defaults to `true`.
   */
  public readonly dialog: InputSignal<boolean> = input(true);
  /**
   * Marks the dialog as busy. While `true` the close button is disabled and Escape and backdrop
   * clicks are ignored. Defaults to `false`.
   */
  public readonly modalProcessing: ModelSignal<boolean> = model(false);
  /** Where the dialog sits on screen: `top`, `left`, `right`, `bottom` or `center`. Defaults to `center`. */
  public readonly position: InputSignal<'top' | 'left' | 'right' | 'bottom' | 'center'> = input<
    'top' | 'left' | 'right' | 'bottom' | 'center'
  >('center');
  /** Width of the dialog. Defaults to `auto`, which fits the content. */
  public readonly size: InputSignal<ModalSize> = input<ModalSize>('auto');
  /** Heading of the dialog, shown as given. Without a title the header and its close icon are not shown. */
  public readonly title: InputSignal<string | undefined> = input<string>();

  /** Emits after the dialog closes, however it was closed. */
  public readonly closed: OutputEmitterRef<void> = output<void>();
  //#endregion

  //#region Variables
  private readonly _isOpen: WritableSignal<boolean> = signal(false);
  private readonly bodyElement: Signal<ElementRef<HTMLElement> | undefined> =
    viewChild<ElementRef<HTMLElement>>('bodyElement');
  private clickedOutside = false;
  private elementRef: ElementRef;
  private readonly modalStack: ModalStackService = inject(ModalStackService);

  protected readonly baseId: string = `lib-modal-${nextId++}`;
  protected readonly bodyId: string = `${this.baseId}-body`;
  protected readonly titleId: string = `${this.baseId}-title`;
  /** Whether the content is taller or wider than the body, which then has to be reachable to scroll by keyboard. */
  protected readonly isBodyScrollable: WritableSignal<boolean> = signal(false);
  //#endregion

  //#region Properties
  /** Whether the dialog is open. */
  public readonly isOpen: Signal<boolean> = this._isOpen.asReadonly();

  /** Whether another modal is open over this one. It is then `inert`: out of reach until that one closes. */
  protected readonly isCovered: Signal<boolean> = computed(() =>
    this.modalStack.isCovered(this.elementRef.nativeElement),
  );

  /** Puts a modal over the ones opened before it, whatever their order in the page. */
  protected readonly zIndex: Signal<string | null> = computed(() => {
    const level: number = this.modalStack.levelOf(this.elementRef.nativeElement);
    return level > 0 ? `calc(var(--z-modal) + ${level})` : null;
  });
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();

    this.elementRef = inject(ElementRef);

    effect((onCleanup: EffectCleanupRegisterFn) => {
      const body: HTMLElement | undefined = this.bodyElement()?.nativeElement;
      if (!this.isOpen() || !body || typeof ResizeObserver !== 'function') {
        return;
      }

      // The content too: it can outgrow a body that already takes all the height it can get.
      const observer: ResizeObserver = new ResizeObserver(() =>
        this.isBodyScrollable.set(body.scrollHeight > body.clientHeight || body.scrollWidth > body.clientWidth),
      );
      [body, ...Array.from(body.children)].forEach((element: Element) => observer.observe(element));
      onCleanup(() => observer.disconnect());
    });
  }

  /**
   * Moves the host to `<body>`.
   *
   * The host is `fixed` at `z-index: 50`, which ought to put it over everything. It did not: a
   * modal opened from a view rendered *under* the navigation, and the tab strip stayed visible and
   * clickable behind it. z-index only ranks siblings inside one stacking context, and the panel
   * these views render in is its own — it has to be, so the glass layer behind it can sit at -1
   * without falling through the app backdrop. Inside that context the modal's 50 counts for
   * nothing against the sidebar's 20 outside it, and it can never reach over the strip either.
   *
   * A bigger number cannot fix that, and dropping the isolation breaks the glass. Leaving the
   * context is the fix, and the body is the one place with nothing above it.
   *
   * Angular keeps rendering into this element wherever it sits, and injection does not care where
   * the node ends up — the forms and datasets these modals reach for still resolve through the
   * component tree.
   */
  public ngOnInit(): void {
    // Guarded because the logic specs build these components with Object.create() and never give
    // them a host; there is nothing to move then, and nothing to do.
    const host: HTMLElement | undefined = this.elementRef?.nativeElement;
    host?.ownerDocument.body.appendChild(host);
  }

  /** Angular drops the view but not the node, now that the host is no longer where it was created. */
  public override ngOnDestroy(): void {
    const host: HTMLElement | undefined = this.elementRef?.nativeElement;
    if (host) {
      this.modalStack.close(host);
      host.remove();
    }

    super.ngOnDestroy();
  }
  //#endregion

  //#region Event handlers
  protected onCloseClick(): void {
    if (!this.modalProcessing() && this.isOpen()) {
      this.closeModal();
    }
  }

  /**
   * Refuses the native submission of the form the content sits in.
   *
   * A submit button in here -- framework-button-filters' Confirm is one, and any <button> without a
   * type is another -- makes the browser submit this form once the button's own click handler has
   * run: a GET to the current URL, which reloads the whole application. Before the host moved to
   * <body> the submit bubbled through the consumer, and the FormGroupDirective of its [formGroup]
   * binding cancelled it; that was never this component's doing, and it stopped when the event
   * stopped passing through the consumer. A modal is never meant to submit natively, so the form
   * says so itself, wherever the host lives.
   *
   * Only the default is prevented. The event still bubbles, and the click that caused it has already
   * done its work.
   */
  protected onFormSubmit(event: Event): void {
    event.preventDefault();
  }
  //#endregion

  //#region Public methods
  /** Closes the dialog if it is open. Does nothing otherwise. */
  public closeModal(): void {
    if (this.isOpen()) {
      this.toggleModal();
    }
  }

  /**
   * Opens the dialog when closed and closes it when open. Opening focuses the first element with
   * `autofocus`, or the dialog when there is none. Closing emits `closed` and gives the focus back
   * to the element that had it.
   */
  public toggleModal(): void {
    if (this._isOpen()) {
      this._isOpen.set(false);
      this.modalStack.close(this.elementRef.nativeElement);
      this.closed.emit();
    } else {
      this.clickedOutside = false;
      this._isOpen.set(true);
      this.modalStack.open(this.elementRef.nativeElement);
    }
  }
  //#endregion

  //#region Private methods
  //#endregion

  //#region Host listeners
  @HostListener('body:mousedown', ['$event'])
  protected bodyMouseDown(event: MouseEvent): void {
    if (this.dialog() && this.isOpen()) {
      const target: HTMLElement = <HTMLElement>event.target;

      this.clickedOutside =
        (!this.modalProcessing() &&
          event.button === 0 &&
          target.closest('lib-modal') === this.elementRef.nativeElement &&
          !target.closest('.modal-content')) ??
        false;
    }
  }

  @HostListener('body:mouseup', ['$event'])
  protected bodyMouseUp(event: MouseEvent): void {
    if (this.dialog() && this.isOpen()) {
      if (this.clickedOutside && !this.modalProcessing()) {
        this.toggleModal();
      }
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  protected documentKeyDown(event: Event): void {
    event = event || window.event;

    // keyCode is the fallback for engines predating KeyboardEvent.key.
    const isEscape: boolean =
      'key' in event ? event.key === 'Escape' || event.key === 'Esc' : (<KeyboardEvent>event).keyCode === 27;

    const isTop: boolean = this.modalStack.isTopFor(this.elementRef.nativeElement, event);

    if (!this.modalProcessing() && this.isOpen() && isEscape && isTop) {
      this.toggleModal();
    }
  }
  //#endregion
}
