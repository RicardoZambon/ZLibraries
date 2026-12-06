import { createEnvironmentInjector, EnvironmentInjector, Provider } from '@angular/core';
import { provideThemeDefault, ThemeService } from '@zambon-dev/ui/shared';

// Keyed by the root injector, so each application gets its own, for example each route a
// prerender renders in one process.
const shared = new WeakMap<EnvironmentInjector, ThemeService>();

/**
 * The site's one ThemeService, shared by the header's switch and every live example.
 *
 * Each live example boots as its own application. With a service of its own, a theme picked in
 * an example and the header's choice drifted apart: the header kept its old preference and
 * overwrote the page on the next OS change. Both now read and write this instance.
 *
 * It lives in an injector made from `root`, the docs application's root injector, with the
 * site's default: follow the operating system until the reader picks a theme, as the pre-paint
 * snippet in index.html does. Only lazy code imports this file, so the shared entry point stays
 * out of the first load.
 */
export function docsThemeService(root: EnvironmentInjector): ThemeService {
  let service: ThemeService | undefined = shared.get(root);
  if (!service) {
    service = createEnvironmentInjector([ThemeService, provideThemeDefault('system')], root).get(ThemeService);
    shared.set(root, service);
  }
  return service;
}

/** Provides the site's shared ThemeService in another application, such as a live example. */
export function provideDocsThemeService(root: EnvironmentInjector): Provider {
  return { provide: ThemeService, useValue: docsThemeService(root) };
}
