import { ApplicationRef, Component, inject } from '@angular/core';
import { ThemeService, ThemeSwitchComponent } from '@zambon-dev/ui/shared';
import { docsThemeService } from './docs-theme';

/**
 * The package's theme switch, wired to the site's shared ThemeService; see docsThemeService.
 *
 * An application would put `provideThemeDefault('system')` in its app config. Here that import
 * would pull the shared entry point into the first load: the site builds the package from source,
 * where importing one name from the barrel keeps all of its components. So the service is
 * provided on this component, which only loads inside the shell's @defer block.
 */
@Component({
  selector: 'docs-theme-switch',
  imports: [ThemeSwitchComponent],
  providers: [{ provide: ThemeService, useFactory: () => docsThemeService(inject(ApplicationRef).injector) }],
  template: `<shared-theme-switch />`,
  // Leaves the header layout as if the switch sat in it directly.
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class DocsThemeSwitch {}
