import { Component } from '@angular/core';
import { BadgeComponent } from '@zambon-dev/ui/library';

/** The six intents side by side, plain and with a dot. The intent says what the status means. */
@Component({
  selector: 'example-badge-intents',
  imports: [BadgeComponent],
  template: `
    <div class="flex flex-col gap-3 p-4">
      <div class="flex flex-wrap items-center gap-2">
        <lib-badge>Draft</lib-badge>
        <lib-badge intent="success">Active</lib-badge>
        <lib-badge intent="warning">Pending</lib-badge>
        <lib-badge intent="danger">Blocked</lib-badge>
        <lib-badge intent="info">In review</lib-badge>
        <lib-badge intent="accent">New</lib-badge>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <lib-badge [dot]="true">Draft</lib-badge>
        <lib-badge intent="success" [dot]="true">Active</lib-badge>
        <lib-badge intent="warning" [dot]="true">Pending</lib-badge>
        <lib-badge intent="danger" [dot]="true">Blocked</lib-badge>
        <lib-badge intent="info" [dot]="true">In review</lib-badge>
        <lib-badge intent="accent" [dot]="true">New</lib-badge>
      </div>
    </div>
  `,
})
export class BadgeIntentsExample {}
