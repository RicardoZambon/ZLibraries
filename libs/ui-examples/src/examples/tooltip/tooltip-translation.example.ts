import { Component, signal, WritableSignal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonComponent, TooltipDirective } from '@zambon-dev/ui/library';

/**
 * The hint is a translation key, translated in the current language. The checkbox switches the
 * tooltip off with `tooltipDisabled`, and `tooltipDelay` makes it show at once.
 */
@Component({
  selector: 'example-tooltip-translation',
  imports: [ButtonComponent, TooltipDirective, TranslatePipe],
  template: `
    <div class="flex items-center gap-4 p-4">
      <lib-button
        intent="secondary"
        icon="fa-solid fa-rotate"
        [ariaLabel]="'Button-Refresh' | translate"
        libTooltip="Button-Refresh"
        [tooltipDisabled]="!enabled()"
        [tooltipDelay]="0"
      ></lib-button>

      <label class="flex items-center gap-2">
        <input type="checkbox" [checked]="enabled()" (change)="enabled.set(!enabled())" />
        Tooltip enabled
      </label>
    </div>
  `,
})
export class TooltipTranslationExample {
  protected readonly enabled: WritableSignal<boolean> = signal(true);
}
