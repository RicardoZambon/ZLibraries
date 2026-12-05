import { Component } from '@angular/core';
import { BadgeComponent, BadgeIntent } from '@zambon-dev/ui/library';

interface Order {
  number: string;
  customer: string;
  status: string;
  intent: BadgeIntent;
  icon: string;
}

/** A status column in a list of rows. Each badge has an icon that repeats what its text says. */
@Component({
  selector: 'example-badge-in-rows',
  imports: [BadgeComponent],
  template: `
    <div class="p-4">
      <div class="grid grid-cols-[6rem_1fr_11rem] max-w-xl text-sm">
        <span class="px-3 py-2 border-b font-bold">Order</span>
        <span class="px-3 py-2 border-b font-bold">Customer</span>
        <span class="px-3 py-2 border-b font-bold">Status</span>
        @for (order of orders; track order.number) {
          <span class="px-3 py-2 border-b">{{ order.number }}</span>
          <span class="px-3 py-2 border-b truncate">{{ order.customer }}</span>
          <span class="px-3 py-2 border-b">
            <lib-badge [intent]="order.intent" [icon]="order.icon">{{ order.status }}</lib-badge>
          </span>
        }
      </div>
    </div>
  `,
})
export class BadgeInRowsExample {
  protected readonly orders: Order[] = [
    { number: '1001', customer: 'Ada Lovelace', status: 'Paid', intent: 'success', icon: 'fa-solid fa-check' },
    {
      number: '1002',
      customer: 'Grace Hopper',
      status: 'Awaiting payment',
      intent: 'warning',
      icon: 'fa-solid fa-clock',
    },
    { number: '1003', customer: 'Alan Turing', status: 'Cancelled', intent: 'danger', icon: 'fa-solid fa-xmark' },
    { number: '1004', customer: 'Katherine Johnson', status: 'Shipped', intent: 'info', icon: 'fa-solid fa-truck' },
    { number: '1005', customer: 'Edsger Dijkstra', status: 'Draft', intent: 'neutral', icon: 'fa-solid fa-pen' },
  ];
}
