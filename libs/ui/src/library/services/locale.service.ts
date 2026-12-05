import { computed, inject, Injectable, LOCALE_ID, Signal, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { merge } from 'rxjs';
import { isValidLocale } from '../helpers/locale-format';

/**
 * The locale of the language the application shows, as a signal.
 *
 * Angular's `LOCALE_ID` is fixed when the application starts, but the language can change at run
 * time through ngx-translate. Date and number fields read this service instead, so they follow the
 * language the user picked rather than the browser's or the start-up one.
 *
 * The locale comes from, in order:
 *
 * 1. The `locale` translation key of the current language (the framework files ship `en-US` and
 *    `pt-BR`).
 * 2. The current ngx-translate language code, when it is a valid locale tag.
 * 3. Angular's `LOCALE_ID`.
 */
@Injectable({
  providedIn: 'root',
})
export class LocaleService {
  //#region Variables
  private readonly fallbackLocale: string = inject(LOCALE_ID);
  private readonly translate: TranslateService | null = inject(TranslateService, { optional: true });

  /** Bumped whenever the language or its translations change, so `locale` reads them again. */
  private readonly languageChanged: WritableSignal<number> = signal(0);
  //#endregion

  //#region Properties
  /** The current locale tag, such as `pt-BR`. Updates when the application language changes. */
  public readonly locale: Signal<string> = computed(() => {
    this.languageChanged();
    return this.resolveLocale();
  });
  //#endregion

  //#region Constructor
  constructor() {
    if (this.translate) {
      merge(this.translate.onLangChange, this.translate.onTranslationChange, this.translate.onDefaultLangChange)
        .pipe(takeUntilDestroyed())
        .subscribe(() => this.languageChanged.update((count: number) => count + 1));
    }
  }
  //#endregion

  //#region Private methods
  private resolveLocale(): string {
    if (this.translate) {
      const fromKey: unknown = this.translate.currentLang ? this.translate.instant('locale') : undefined;
      if (fromKey !== 'locale' && isValidLocale(fromKey)) {
        return fromKey;
      }

      const language: string | undefined = this.translate.currentLang || this.translate.defaultLang;
      if (isValidLocale(language)) {
        return language;
      }
    }
    return this.fallbackLocale;
  }
  //#endregion
}
