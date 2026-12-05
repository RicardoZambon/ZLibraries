import { Component, signal, WritableSignal } from '@angular/core';
import { ButtonComponent, SkeletonComponent } from '@zambon-dev/ui/library';

/**
 * A profile card that shows a placeholder built from skeletons while it loads. The card, not the
 * skeletons, carries `aria-busy`, so a screen reader knows the content is on its way.
 */
@Component({
  selector: 'example-skeleton-card',
  imports: [ButtonComponent, SkeletonComponent],
  template: `
    <div class="flex flex-col items-start gap-3 p-4 max-w-md">
      <lib-button (click)="loading.set(!loading())">{{ loading() ? 'Show content' : 'Show placeholder' }}</lib-button>

      <section class="w-full rounded-xl border p-4" [attr.aria-busy]="loading()">
        @if (loading()) {
          <div class="flex items-center gap-3">
            <lib-skeleton shape="circle" width="3rem"></lib-skeleton>
            <lib-skeleton width="60%" height="0.875rem"></lib-skeleton>
          </div>
          <lib-skeleton class="mt-4" [lines]="3"></lib-skeleton>
          <lib-skeleton class="mt-4" shape="block" height="6rem"></lib-skeleton>
        } @else {
          <div class="flex items-center gap-3">
            <span
              class="flex h-12 w-12 items-center justify-center rounded-full bg-accent font-bold text-content-on-accent"
              aria-hidden="true"
              >AL</span
            >
            <h3 class="font-bold">Ada Lovelace</h3>
          </div>
          <p class="mt-4 text-sm">
            Wrote the first published program for the Analytical Engine, and saw that the machine could work on more
            than numbers.
          </p>
          <div class="mt-4 h-24 rounded-md bg-accent-weak"></div>
        }
      </section>
    </div>
  `,
})
export class SkeletonCardExample {
  protected readonly loading: WritableSignal<boolean> = signal(true);
}
