import { Component, ElementRef, signal, Signal, viewChild, viewChildren, WritableSignal } from '@angular/core';
import { ButtonComponent } from '@zambon-dev/ui/library';

/**
 * A button that opens a menu. `ariaHasPopup` and `ariaExpanded` tell a screen reader what the
 * button opens and whether it is open. When the menu closes, `focus()` returns focus to the button.
 */
@Component({
  selector: 'example-button-menu-trigger',
  imports: [ButtonComponent],
  template: `
    <div class="relative inline-block p-4" style="min-height: 12rem">
      <lib-button
        #trigger
        icon="fa-solid fa-ellipsis"
        ariaHasPopup="menu"
        [ariaExpanded]="isOpen()"
        (click)="toggle()"
        (keydown.arrowDown)="open()"
        >Actions</lib-button
      >

      @if (isOpen()) {
        <ul
          class="absolute mt-1 flex flex-col rounded border p-1"
          style="background: var(--color-surface-solid); color: var(--color-content-primary); border-color: var(--color-line); min-width: 10rem"
          role="menu"
          aria-label="Actions"
        >
          @for (action of actions; track action) {
            <li role="none">
              <button
                #item
                type="button"
                role="menuitem"
                class="w-full px-3 py-1.5 text-left"
                (click)="close()"
                (keydown.escape)="close()"
                (keydown.arrowDown)="move(1, $event)"
                (keydown.arrowUp)="move(-1, $event)"
              >
                {{ action }}
              </button>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class ButtonMenuTriggerExample {
  protected readonly actions: readonly string[] = ['Rename', 'Duplicate', 'Archive'];
  protected readonly isOpen: WritableSignal<boolean> = signal(false);

  private readonly items: Signal<readonly ElementRef<HTMLButtonElement>[]> = viewChildren('item', { read: ElementRef });
  private readonly trigger: Signal<ButtonComponent> = viewChild.required<ButtonComponent>('trigger');

  protected toggle(): void {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  protected open(): void {
    this.isOpen.set(true);
    // The items render on the next pass, so focus the first one after it.
    setTimeout(() => this.items()[0]?.nativeElement.focus());
  }

  protected close(): void {
    this.isOpen.set(false);
    this.trigger().focus();
  }

  protected move(step: number, event: Event): void {
    event.preventDefault();
    const items: HTMLButtonElement[] = this.items().map((item: ElementRef<HTMLButtonElement>) => item.nativeElement);
    const current: number = items.indexOf(<HTMLButtonElement>document.activeElement);
    items[(current + step + items.length) % items.length]?.focus();
  }
}
