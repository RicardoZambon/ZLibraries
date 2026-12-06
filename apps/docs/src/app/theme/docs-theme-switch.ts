import { Component } from '@angular/core';
import { provideThemeDefault, ThemeService, ThemeSwitchComponent } from '@zambon-dev/ui/shared';

/**
 * The package's theme switch, with the site's default: follow the operating system until the
 * reader picks a theme, as the pre-paint snippet in index.html does.
 *
 * An application would put `provideThemeDefault('system')` in its app config. Here that import
 * would pull the shared entry point into the first load: the site builds the package from source,
 * where importing one name from the barrel keeps all of its components. So the default and the
 * service are provided on this component, which only loads inside the shell's @defer block. The
 * live examples boot as their own applications, each with its own ThemeService, and get the same
 * default in ExampleIsland.
 */
@Component({
  selector: 'docs-theme-switch',
  imports: [ThemeSwitchComponent],
  providers: [ThemeService, provideThemeDefault('system')],
  template: `<shared-theme-switch />`,
  // Leaves the header layout as if the switch sat in it directly.
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class DocsThemeSwitch {}
