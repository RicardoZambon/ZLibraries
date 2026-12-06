import { TestBed } from '@angular/core/testing';
import { provideThemeDefault, THEME_STORAGE_KEY, ThemePreference, ThemeService } from './theme.service';

describe('ThemeService', () => {
  const attribute = () => document.documentElement.getAttribute('data-theme');

  beforeEach(() => {
    localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.removeAttribute('data-theme');
    TestBed.resetTestingModule();
  });

  afterAll(() => {
    localStorage.removeItem(THEME_STORAGE_KEY);
    document.documentElement.removeAttribute('data-theme');
  });

  it('applies light when nothing has been chosen and nothing is on the document', () => {
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();

    expect(theme.preference()).toBe('light');
    expect(attribute()).toBe('light');
  });

  it('restores a stored choice', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    const theme = TestBed.inject(ThemeService);
    TestBed.tick();

    expect(theme.preference()).toBe('dark');
    expect(attribute()).toBe('dark');
  });

  it('honours an attribute already on the document when nothing is stored', () => {
    // This is what the pre-paint snippet leaves behind, and what an application that hardcodes
    // the attribute without offering a switch means. Assuming light here overwrote both as soon
    // as the first screen containing the switch rendered.
    document.documentElement.setAttribute('data-theme', 'dark');

    const theme = TestBed.inject(ThemeService);
    TestBed.tick();

    expect(theme.preference()).toBe('dark');
    expect(attribute()).toBe('dark');
  });

  it('prefers a stored choice over the attribute, because the user chose it', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem(THEME_STORAGE_KEY, 'light');

    const theme = TestBed.inject(ThemeService);
    TestBed.tick();

    expect(theme.preference()).toBe('light');
    expect(attribute()).toBe('light');
  });

  it('writes the choice to the document and to storage', () => {
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();

    theme.setPreference('dark');
    TestBed.tick();

    expect(attribute()).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('steps light, dark, system and back', () => {
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();

    theme.cyclePreference();
    expect(theme.preference()).toBe('dark');

    theme.cyclePreference();
    expect(theme.preference()).toBe('system');

    theme.cyclePreference();
    expect(theme.preference()).toBe('light');
  });

  describe('with a default preference', () => {
    /** A stand-in for the OS setting, which jsdom does not have, that can change while a test runs. */
    function stubSystemTheme(dark: boolean): (dark: boolean) => void {
      let listener: ((event: { matches: boolean }) => void) | undefined;
      const query = {
        get matches(): boolean {
          return dark;
        },
        addEventListener: (_: string, callback: (event: { matches: boolean }) => void): void => {
          listener = callback;
        },
      };
      Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => query });
      return (next: boolean): void => {
        dark = next;
        listener?.({ matches: next });
      };
    }

    afterEach(() => {
      delete (window as { matchMedia?: unknown }).matchMedia;
    });

    it('uses the default instead of the attribute when nothing is stored', () => {
      stubSystemTheme(true);
      // The pre-paint snippet resolved `system` to dark. The service must not take that as a choice.
      document.documentElement.setAttribute('data-theme', 'dark');
      TestBed.configureTestingModule({ providers: [provideThemeDefault('system')] });

      const theme = TestBed.inject(ThemeService);
      TestBed.tick();

      expect(theme.preference()).toBe('system');
      expect(attribute()).toBe('dark');
    });

    it('keeps following the operating system when the default is `system`', () => {
      const setSystemDark = stubSystemTheme(true);
      document.documentElement.setAttribute('data-theme', 'dark');
      TestBed.configureTestingModule({ providers: [provideThemeDefault('system')] });
      TestBed.inject(ThemeService);
      TestBed.tick();

      setSystemDark(false);
      TestBed.tick();

      expect(attribute()).toBe('light');
    });

    it('still prefers a stored choice over the default', () => {
      localStorage.setItem(THEME_STORAGE_KEY, 'light');
      TestBed.configureTestingModule({ providers: [provideThemeDefault('dark')] });

      const theme = TestBed.inject(ThemeService);
      TestBed.tick();

      expect(theme.preference()).toBe('light');
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    });

    it('ignores a default that is not a theme preference', () => {
      document.documentElement.setAttribute('data-theme', 'dark');
      TestBed.configureTestingModule({ providers: [provideThemeDefault('auto' as ThemePreference)] });

      const theme = TestBed.inject(ThemeService);
      TestBed.tick();

      expect(theme.preference()).toBe('dark');
      expect(attribute()).toBe('dark');
    });

    it('does not store the default, so changing it later reaches every user who never chose', () => {
      TestBed.configureTestingModule({ providers: [provideThemeDefault('dark')] });

      TestBed.inject(ThemeService);
      TestBed.tick();

      expect(attribute()).toBe('dark');
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    });
  });

  it('resolves `system` to a concrete theme, so the stylesheet never sees it', () => {
    const theme = TestBed.inject(ThemeService);
    TestBed.tick();

    theme.setPreference('system');
    TestBed.tick();

    expect(theme.preference()).toBe('system');
    expect(['light', 'dark']).toContain(theme.resolved());
    expect(['light', 'dark']).toContain(attribute());
  });
});
