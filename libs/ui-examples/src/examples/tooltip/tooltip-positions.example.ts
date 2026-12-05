import { Component } from '@angular/core';
import { ButtonComponent, TooltipDirective } from '@zambon-dev/ui/library';

/**
 * The four preferred sides. When there is no room on that side, the tooltip flips to the opposite
 * one, then to the other axis. `start` and `end` follow the text direction.
 */
@Component({
  selector: 'example-tooltip-positions',
  imports: [ButtonComponent, TooltipDirective],
  template: `
    <div class="flex flex-wrap items-center justify-center gap-3 p-10">
      <lib-button libTooltip="Shown above" tooltipPosition="top">Top</lib-button>
      <lib-button libTooltip="Shown below" tooltipPosition="bottom">Bottom</lib-button>
      <lib-button libTooltip="Shown before the button" tooltipPosition="start">Start</lib-button>
      <lib-button libTooltip="Shown after the button" tooltipPosition="end">End</lib-button>
    </div>
  `,
})
export class TooltipPositionsExample {}
