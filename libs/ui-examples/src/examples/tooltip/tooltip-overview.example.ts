import { Component } from '@angular/core';
import { ButtonComponent, TooltipDirective } from '@zambon-dev/ui/library';

/**
 * Hints on a toolbar of icon-only buttons. Hover or tab to a button to see its hint. Each button
 * still has its own `ariaLabel`, because a tooltip describes a control but does not name it.
 */
@Component({
  selector: 'example-tooltip-overview',
  imports: [ButtonComponent, TooltipDirective],
  template: `
    <div class="flex items-center gap-3 p-4">
      <lib-button intent="ghost" icon="fa-solid fa-plus" ariaLabel="Add" libTooltip="Add a record"></lib-button>
      <lib-button
        intent="ghost"
        icon="fa-solid fa-rotate"
        ariaLabel="Refresh"
        libTooltip="Load the list again from the server"
      ></lib-button>
      <lib-button
        intent="ghost"
        icon="fa-solid fa-trash"
        ariaLabel="Delete"
        libTooltip="Delete the selected records. You are asked to confirm first."
      ></lib-button>
      <lib-button intent="primary" icon="fa-solid fa-floppy-disk" libTooltip="Ctrl+S">Save</lib-button>
    </div>
  `,
})
export class TooltipOverviewExample {}
