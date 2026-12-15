/**
 * The floating-surface tokens overridden on the document root, as a theme for touch screens might
 * set them: a wider gap to the trigger, more room around the rows, 44px rows and rounder corners.
 * Every popover follows. The values are only an example.
 */
export const TOUCH_FLOATING_SURFACE: Readonly<Record<string, string>> = {
  '--popover-offset': '0.5rem',
  '--popover-padding': '0.5rem',
  '--popover-radius': '1rem',
  '--popover-item-min-height': '2.75rem',
  '--popover-item-padding': '0.75rem 1rem',
  '--popover-item-radius': 'var(--radius-control)',
};

/**
 * Sets tokens on the document root, where an overlay rendered outside the story still inherits
 * them, and returns the cleanup that removes them. Use it as a story's `beforeEach`.
 */
export function setRootTokens(tokens: Readonly<Record<string, string>>): () => void {
  const style: CSSStyleDeclaration = document.documentElement.style;
  Object.entries(tokens).forEach(([name, value]: [string, string]) => style.setProperty(name, value));
  return () => Object.keys(tokens).forEach((name: string) => style.removeProperty(name));
}
