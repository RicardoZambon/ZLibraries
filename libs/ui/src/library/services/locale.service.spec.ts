import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { LocaleService } from './locale.service';

describe(LocaleService.name, () => {
  describe('with ngx-translate', () => {
    let translate: TranslateService;
    let service: LocaleService;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [provideTranslateService(), { provide: LOCALE_ID, useValue: 'de-DE' }],
      });
      translate = TestBed.inject(TranslateService);
      service = TestBed.inject(LocaleService);
    });

    it('reads the locale key of the current language', () => {
      translate.setTranslation('pt', { locale: 'pt-BR' });
      translate.use('pt');

      expect(service.locale()).toBe('pt-BR');
    });

    it('follows a language change', () => {
      translate.setTranslation('en', { locale: 'en-US' });
      translate.setTranslation('pt', { locale: 'pt-BR' });
      translate.use('en');
      expect(service.locale()).toBe('en-US');

      translate.use('pt');

      expect(service.locale()).toBe('pt-BR');
    });

    it('follows translations that arrive after the language was chosen', () => {
      translate.setTranslation('pt', {});
      translate.use('pt');
      expect(service.locale()).toBe('pt');

      translate.setTranslation('pt', { locale: 'pt-BR' }, true);

      expect(service.locale()).toBe('pt-BR');
    });

    it('falls back to the language code when the locale key is missing', () => {
      translate.setTranslation('es', { Hello: 'Hola' });
      translate.use('es');

      expect(service.locale()).toBe('es');
    });

    it('ignores a locale key that is not a locale tag', () => {
      translate.setTranslation('fr', { locale: 'not a locale' });
      translate.use('fr');

      expect(service.locale()).toBe('fr');
    });

    it('falls back to LOCALE_ID when no language is set', () => {
      expect(service.locale()).toBe('de-DE');
    });
  });

  describe('without ngx-translate', () => {
    it('uses LOCALE_ID', () => {
      TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'pt-BR' }] });

      expect(TestBed.inject(LocaleService).locale()).toBe('pt-BR');
    });
  });
});
