/** What a toast reports. It picks the icon, the colour and how the toast is announced. */
export type ToastIntent = 'success' | 'error' | 'warning' | 'info';

/** Options for `ToastService.show()`. */
export interface ToastOptions {
  /** Translation key or text of the message. */
  message: string;
  /** Translation key or text shown in bold above the message. Optional. */
  title?: string;
  /** Values for the placeholders in `message` and `title`, such as `{ count: 3 }`. */
  params?: Record<string, unknown>;
  /** What the toast reports. Defaults to `info`. */
  intent?: ToastIntent;
  /**
   * Milliseconds before the toast closes by itself. `0` keeps it until the user closes it. Defaults
   * to `5000`, except for `error`, which stays until closed.
   */
  duration?: number;
}

/** Options for the shortcut methods such as `ToastService.success()`. The method sets the intent. */
export type ToastShortcutOptions = Omit<ToastOptions, 'message' | 'intent'>;

/** A toast on screen. `ToastService.toasts` lists them, oldest first. */
export interface Toast {
  /** Id returned by `show()`. Pass it to `dismiss()`. */
  readonly id: number;
  /** Translation key or text of the message. */
  readonly message: string;
  /** Translation key or text of the title, if any. */
  readonly title?: string;
  /** Values for the placeholders in `message` and `title`. */
  readonly params?: Record<string, unknown>;
  /** What the toast reports. */
  readonly intent: ToastIntent;
  /** Milliseconds before the toast closes by itself. `0` means it stays until closed. */
  readonly duration: number;
}

/** How many toasts show at once. A new toast beyond this closes the oldest one. */
export const TOAST_MAX_VISIBLE = 5;

/** Default `duration` for each intent, in milliseconds. `0` means the toast stays until closed. */
export const TOAST_DEFAULT_DURATIONS: Readonly<Record<ToastIntent, number>> = {
  error: 0,
  info: 5000,
  success: 5000,
  warning: 5000,
};
