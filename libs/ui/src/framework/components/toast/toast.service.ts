import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  createGlobalPositionStrategy,
  createNoopScrollStrategy,
  createOverlayRef,
  OverlayRef,
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, inject, Injectable, Injector, PLATFORM_ID, Signal, signal, WritableSignal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { TOAST_STACK_SOURCE, ToastStackComponent, ToastStackSource } from './toast-stack.component';
import {
  Toast,
  TOAST_DEFAULT_DURATIONS,
  TOAST_MAX_VISIBLE,
  ToastIntent,
  ToastOptions,
  ToastShortcutOptions,
} from './toast.models';

interface ToastTimer {
  handle?: ReturnType<typeof setTimeout>;
  remaining: number;
  startedAt: number;
}

/**
 * Shows short, non-blocking messages in the bottom-right corner of the screen. The first call adds
 * the container to the page, so a template needs nothing.
 *
 * Each toast is read out through the CDK `LiveAnnouncer`: politely for success, info and warning,
 * and assertively for an error. The announcer keeps one live region on the page, which screen
 * readers watch reliably; a toast that arrived with its text already inside its own live region was
 * often skipped.
 */
@Injectable({ providedIn: 'root' })
export class ToastService implements ToastStackSource {
  //#region Variables
  private readonly announcer: LiveAnnouncer = inject(LiveAnnouncer);
  private readonly injector: Injector = inject(Injector);
  private readonly translate: TranslateService | null = inject(TranslateService, { optional: true });
  private readonly isBrowser: boolean = isPlatformBrowser(inject(PLATFORM_ID));
  private nextId = 1;
  /** Texts of the toasts shown in the current task, read out together once it ends. */
  private pendingAnnouncement?: { texts: string[]; isAssertive: boolean };
  private overlayRef?: OverlayRef;
  private readonly state: WritableSignal<readonly Toast[]> = signal([]);
  private readonly timers: Map<number, ToastTimer> = new Map<number, ToastTimer>();
  //#endregion

  //#region Properties
  /** The toasts on screen, oldest first. */
  public readonly toasts: Signal<readonly Toast[]> = this.state.asReadonly();
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.timers.forEach((timer: ToastTimer) => clearTimeout(timer.handle));
      this.timers.clear();
      this.overlayRef?.dispose();
      this.overlayRef = undefined;
    });
  }
  //#endregion

  //#region Public methods
  /** Closes the toast with this id. Does nothing when it is already gone. */
  public dismiss(id: number): void {
    this.clearTimer(id);
    this.state.update((toasts: readonly Toast[]) => toasts.filter((toast: Toast) => toast.id !== id));
  }

  /** Closes every toast. */
  public dismissAll(): void {
    this.timers.forEach((timer: ToastTimer) => clearTimeout(timer.handle));
    this.timers.clear();
    this.state.set([]);
  }

  /** Shows an error toast. It stays until closed unless `options.duration` says otherwise. Returns its id. */
  public error(message: string, options?: ToastShortcutOptions): number {
    return this.showIntent('error', message, options);
  }

  /** Shows an info toast. Returns its id. */
  public info(message: string, options?: ToastShortcutOptions): number {
    return this.showIntent('info', message, options);
  }

  /** Stops the countdown of a toast, for example while the user reads it. `resume()` restarts it. */
  public pause(id: number): void {
    const timer: ToastTimer | undefined = this.timers.get(id);
    if (!timer?.handle) {
      return;
    }
    clearTimeout(timer.handle);
    timer.handle = undefined;
    timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
  }

  /** Restarts the countdown of a paused toast with the time it had left. */
  public resume(id: number): void {
    const timer: ToastTimer | undefined = this.timers.get(id);
    if (!timer || timer.handle) {
      return;
    }
    this.startTimer(id, timer.remaining);
  }

  /**
   * Shows a toast and returns its id. Beyond five toasts on screen the oldest one closes. The message
   * and title are translation keys, translated with `params`.
   */
  public show(options: ToastOptions): number {
    const intent: ToastIntent = options.intent ?? 'info';
    const toast: Toast = {
      duration: Math.max(0, options.duration ?? TOAST_DEFAULT_DURATIONS[intent]),
      id: this.nextId++,
      intent,
      message: options.message,
      params: options.params,
      title: options.title,
    };

    const next: Toast[] = [...this.state(), toast];
    next.splice(0, Math.max(0, next.length - TOAST_MAX_VISIBLE)).forEach((old: Toast) => this.clearTimer(old.id));
    this.state.set(next);

    if (toast.duration > 0) {
      this.startTimer(toast.id, toast.duration);
    }
    this.ensureContainer();
    this.announce(toast);
    return toast.id;
  }

  /** Shows a success toast. Returns its id. */
  public success(message: string, options?: ToastShortcutOptions): number {
    return this.showIntent('success', message, options);
  }

  /** Shows a warning toast. Returns its id. */
  public warning(message: string, options?: ToastShortcutOptions): number {
    return this.showIntent('warning', message, options);
  }
  //#endregion

  //#region Private methods
  private announce(toast: Toast): void {
    if (!this.isBrowser) {
      return;
    }
    const text: string = [toast.title, toast.message]
      .filter((key: string | undefined): key is string => !!key)
      .map((key: string) => this.translate?.instant(key, toast.params) ?? key)
      .join('. ');

    // The announcer replaces its message on each call, so two toasts shown together would be read
    // as the second alone. Toasts shown in the same task go out as one announcement, assertive when
    // any of them is an error.
    if (this.pendingAnnouncement) {
      this.pendingAnnouncement.texts.push(text);
      this.pendingAnnouncement.isAssertive ||= toast.intent === 'error';
      return;
    }
    this.pendingAnnouncement = { texts: [text], isAssertive: toast.intent === 'error' };
    queueMicrotask(() => {
      const pending: { texts: string[]; isAssertive: boolean } | undefined = this.pendingAnnouncement;
      this.pendingAnnouncement = undefined;
      if (pending) {
        void this.announcer.announce(pending.texts.join(' '), pending.isAssertive ? 'assertive' : 'polite');
      }
    });
  }

  private clearTimer(id: number): void {
    clearTimeout(this.timers.get(id)?.handle);
    this.timers.delete(id);
  }

  private ensureContainer(): void {
    if (this.overlayRef || !this.isBrowser) {
      return;
    }
    this.overlayRef = createOverlayRef(this.injector, {
      panelClass: 'framework-toast-pane',
      // The pane spans the screen plus the 0.5rem it sits past each edge, so the stack can size
      // itself as a share of the visible width. `vw` would count the scrollbar, and the toasts
      // would lose their left margin on a narrow window. The pane takes no clicks (see below).
      // The minimum keeps the pane, a flex item, from shrinking back to the screen's width.
      width: 'calc(100% + 1rem)',
      minWidth: 'calc(100% + 1rem)',
      maxWidth: 'none',
      // The stack's own 1.5rem padding holds the toast shadows, so the pane sits 0.5rem past the
      // edge and the toasts end up 1rem from it.
      positionStrategy: createGlobalPositionStrategy(this.injector).bottom('-0.5rem').right('-0.5rem'),
      scrollStrategy: createNoopScrollStrategy(),
    });
    const portalInjector: Injector = Injector.create({
      parent: this.injector,
      providers: [{ provide: TOAST_STACK_SOURCE, useValue: this }],
    });
    this.overlayRef.attach(new ComponentPortal(ToastStackComponent, null, portalInjector));
    // The pane would otherwise take the clicks that land on the stack's padding. Set after attach:
    // attaching applies the position, which rewrites the pane's inline style.
    this.overlayRef.overlayElement.style.pointerEvents = 'none';
  }

  private showIntent(intent: ToastIntent, message: string, options?: ToastShortcutOptions): number {
    return this.show({ ...options, intent, message });
  }

  private startTimer(id: number, delay: number): void {
    const timer: ToastTimer = this.timers.get(id) ?? { remaining: delay, startedAt: 0 };
    timer.remaining = delay;
    timer.startedAt = Date.now();
    timer.handle = setTimeout(() => this.dismiss(id), delay);
    this.timers.set(id, timer);
  }
  //#endregion
}
