import { BadgeIntent, IListParameters } from '@zambon-dev/ui/library';
import { delay, Observable, of } from 'rxjs';

/**
 * Demo data shared by the data grid examples: a few hundred orders and a small fake API that
 * answers the way a real one would, a block at a time and filtered. A real dataset calls your own
 * service in `getData` instead.
 */

/** An order status, as the API sends it. */
export enum OrderStatus {
  Open = 1,
  Shipped = 2,
  Delivered = 3,
  Cancelled = 4,
}

/** The status texts, as translation keys. A `badge` or `enum` column takes them in `enumValues`. */
export const ORDER_STATUS_TEXTS: Record<OrderStatus, string> = {
  [OrderStatus.Open]: 'Example-Orders-Open',
  [OrderStatus.Shipped]: 'Example-Orders-Shipped',
  [OrderStatus.Delivered]: 'Example-Orders-Delivered',
  [OrderStatus.Cancelled]: 'Example-Orders-Cancelled',
};

/** The badge colour of each status, for a `badge` column's `badgeIntents`. */
export const ORDER_STATUS_INTENTS: Record<OrderStatus, BadgeIntent> = {
  [OrderStatus.Open]: 'info',
  [OrderStatus.Shipped]: 'warning',
  [OrderStatus.Delivered]: 'success',
  [OrderStatus.Cancelled]: 'danger',
};

export interface DemoCustomer {
  name: string;
  city: string;
  country: string;
  email: string;
}

export interface DemoOrder {
  id: number;
  /** A nested object. Columns reach into it with a dot path, such as `customer.name`. */
  customer: DemoCustomer | null;
  product: string;
  quantity: number;
  total: number;
  discount: number;
  /** UTC, without a zone marker, as many APIs send it. */
  orderedOn: string;
  paid: boolean;
  status: OrderStatus;
}

/** The filters the fake API understands. A real API defines its own. */
export interface DemoOrderFilters {
  /** Matches the customer's name, city or the product, ignoring case. */
  search?: string;
  /** One status, as its number. */
  status?: string;
}

const CUSTOMERS: DemoCustomer[] = [
  { name: 'Ana Souza', city: 'São Paulo', country: 'Brazil', email: 'ana.souza@example.com' },
  { name: 'Bruno Lima', city: 'Recife', country: 'Brazil', email: 'bruno.lima@example.com' },
  { name: 'Carla Dias', city: 'Curitiba', country: 'Brazil', email: 'carla.dias@example.com' },
  { name: 'Diego Alves', city: 'Porto Alegre', country: 'Brazil', email: 'diego.alves@example.com' },
  { name: 'Elisa Rocha', city: 'Lisbon', country: 'Portugal', email: 'elisa.rocha@example.com' },
  { name: 'Fábio Nunes', city: 'Porto', country: 'Portugal', email: 'fabio.nunes@example.com' },
  { name: 'Grace Hopper', city: 'New York', country: 'United States', email: 'grace.hopper@example.com' },
  { name: 'Hiro Tanaka', city: 'Osaka', country: 'Japan', email: 'hiro.tanaka@example.com' },
  { name: 'Inês Costa', city: 'Coimbra', country: 'Portugal', email: 'ines.costa@example.com' },
  { name: 'João Pereira', city: 'Belo Horizonte', country: 'Brazil', email: 'joao.pereira@example.com' },
  { name: 'Katarina Novak', city: 'Ljubljana', country: 'Slovenia', email: 'katarina.novak@example.com' },
  { name: 'Lucas Martins', city: 'Salvador', country: 'Brazil', email: 'lucas.martins@example.com' },
];

const PRODUCTS: { name: string; price: number }[] = [
  { name: 'Desk lamp', price: 89.9 },
  { name: 'Office chair', price: 749 },
  { name: 'Standing desk', price: 2190 },
  { name: 'Monitor arm', price: 319.5 },
  { name: 'Mechanical keyboard', price: 459 },
  { name: 'Wireless mouse', price: 129.9 },
  { name: 'Notebook stand', price: 159 },
  { name: 'USB-C dock', price: 899 },
  { name: 'Webcam', price: 389 },
  { name: 'Noise-cancelling headset', price: 1299 },
];

/** The first order's number. */
const FIRST_ORDER_ID = 1001;

/**
 * Builds `count` orders. The values follow from the index alone, so every page load, screenshot
 * and test sees the same rows.
 */
export function createDemoOrders(count: number): DemoOrder[] {
  return Array.from({ length: count }, (_: unknown, index: number): DemoOrder => {
    const product: { name: string; price: number } = pick(PRODUCTS, index, 1);
    const quantity: number = pick([1, 1, 1, 2, 2, 3, 4, 5], index, 2);
    const discount: number = pick([0, 0, 0, 0.05, 0.1, 0.15], index, 3);
    const status: OrderStatus = pick(
      [
        OrderStatus.Delivered,
        OrderStatus.Delivered,
        OrderStatus.Delivered,
        OrderStatus.Shipped,
        OrderStatus.Shipped,
        OrderStatus.Open,
        OrderStatus.Cancelled,
      ],
      index,
      4,
    );
    // One order every 7 hours and 13 minutes, going back from the first days of December 2026.
    const orderedOn: Date = new Date(Date.UTC(2026, 11, 5, 18, 0) - index * (7 * 60 + 13) * 60_000);

    return {
      id: FIRST_ORDER_ID + index,
      customer: pick(CUSTOMERS, index, 5),
      product: product.name,
      quantity,
      total: Math.round(product.price * quantity * (1 - discount) * 100) / 100,
      discount,
      orderedOn: orderedOn.toISOString().slice(0, 19),
      paid: status !== OrderStatus.Open && status !== OrderStatus.Cancelled,
      status,
    };
  });
}

/**
 * Picks an item for one order and one field. The same index and salt always give the same item,
 * but the fields do not move in step, so any customer can have any status.
 */
function pick<T>(items: readonly T[], index: number, salt: number): T {
  // An integer hash: small changes to the input spread across the whole result.
  let hash: number = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return items[((hash ^ (hash >>> 16)) >>> 0) % items.length];
}

/** What a list endpoint returns: one block of rows and the total that matches the filters. */
export interface DemoOrdersPage {
  items: DemoOrder[];
  totalRows: number;
}

/**
 * A fake orders API held in memory. `list` answers like a paged endpoint, as ZWebAPI's lists do: it
 * filters, searches and sorts, then returns the block from `startRow`, `endRow` rows long, after
 * `latency` milliseconds.
 */
export class DemoOrdersApi {
  /** The orders the API holds. Examples that add, change or remove orders edit this list. */
  public readonly orders: DemoOrder[];

  /** How long each answer takes, in milliseconds. Long enough to see the grid's loading text. */
  public latency: number;

  constructor(count: number, latency = 0) {
    this.orders = createDemoOrders(count);
    this.latency = latency;
  }

  public list(parameters: IListParameters): Observable<DemoOrdersPage> {
    const matches: DemoOrder[] = sortOrders(
      searchOrders(this.filter(parameters.filters as DemoOrderFilters | undefined), parameters.search),
      parameters.sort,
    );
    // `endRow` is the block size: how many rows to return from `startRow`.
    const page: DemoOrdersPage = {
      items: matches.slice(parameters.startRow, parameters.startRow + parameters.endRow).map(copyOrder),
      totalRows: matches.length,
    };
    return this.latency > 0 ? of(page).pipe(delay(this.latency)) : of(page);
  }

  /** The next free order number. */
  public nextId(): number {
    return Math.max(FIRST_ORDER_ID - 1, ...this.orders.map((order: DemoOrder) => order.id)) + 1;
  }

  private filter(filters?: DemoOrderFilters): DemoOrder[] {
    const search: string = (filters?.search ?? '').trim().toLocaleLowerCase();
    const status: number | undefined = filters?.status ? Number(filters.status) : undefined;

    return this.orders.filter(
      (order: DemoOrder) =>
        (status === undefined || order.status === status) &&
        (!search ||
          [order.customer?.name, order.customer?.city, order.product].some((text: string | undefined) =>
            text?.toLocaleLowerCase().includes(search),
          )),
    );
  }
}

/**
 * The text the quick search looks in, as `[QuickSearch]` marks it on a ZWebAPI list model. Only
 * text counts there, so the order number is not searched.
 */
function searchableTexts(order: DemoOrder): (string | undefined)[] {
  return [order.customer?.name, order.customer?.city, order.product];
}

/**
 * The quick search: each word must appear in at least one searchable text, ignoring case and
 * accents, as a SQL Server column with an accent-insensitive collation would.
 */
function searchOrders(orders: DemoOrder[], search?: string): DemoOrder[] {
  const words: string[] = fold(search ?? '')
    .split(/\s+/)
    .filter((word: string) => !!word);
  if (!words.length) {
    return orders;
  }
  return orders.filter((order: DemoOrder) => {
    const texts: string[] = searchableTexts(order).map((text: string | undefined) => fold(text ?? ''));
    return words.every((word: string) => texts.some((text: string) => text.includes(word)));
  });
}

/** Lower case, without accents, so "joao" finds "João". */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase();
}

/**
 * The fields the API sorts by, by the flat names a ZWebAPI list model gives them. A nested value has
 * its path flattened: the grid sends `customerName` for a `customer.name` column. Any other name,
 * a dot path included, is ignored, as ZWebAPI ignores it.
 */
const SORT_FIELDS: Record<string, (order: DemoOrder) => unknown> = {
  id: (order: DemoOrder) => order.id,
  customerName: (order: DemoOrder) => order.customer?.name,
  customerCity: (order: DemoOrder) => order.customer?.city,
  customerCountry: (order: DemoOrder) => order.customer?.country,
  product: (order: DemoOrder) => order.product,
  quantity: (order: DemoOrder) => order.quantity,
  total: (order: DemoOrder) => order.total,
  discount: (order: DemoOrder) => order.discount,
  orderedOn: (order: DemoOrder) => order.orderedOn,
  paid: (order: DemoOrder) => order.paid,
  status: (order: DemoOrder) => order.status,
};

/**
 * The sort: `{ [field]: 'asc' | 'desc' }`, by the names in `SORT_FIELDS`. Orders with the same value
 * keep their order by number, so blocks never repeat or skip an order.
 */
function sortOrders(orders: DemoOrder[], sort?: { [key: string]: string }): DemoOrder[] {
  const fields: [(order: DemoOrder) => unknown, string][] = Object.entries(sort ?? {})
    .filter(([field]: [string, string]) => field in SORT_FIELDS)
    .map(([field, direction]: [string, string]) => [SORT_FIELDS[field], direction]);
  if (!fields.length) {
    return orders;
  }
  return [...orders].sort((a: DemoOrder, b: DemoOrder) => {
    for (const [read, direction] of fields) {
      const result: number = compareValues(read(a), read(b));
      if (result !== 0) {
        return direction === 'desc' ? -result : result;
      }
    }
    return a.id - b.id;
  });
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) {
    return 0;
  }
  if (a === null || a === undefined) {
    return -1;
  }
  if (b === null || b === undefined) {
    return 1;
  }
  if (typeof a === 'string' && typeof b === 'string') {
    return a.localeCompare(b);
  }
  return (a as number) < (b as number) ? -1 : 1;
}

/**
 * A copy of the order, as a real API sends fresh objects. The grid writes its own row key onto
 * each row it receives, and that must not leak into the API's list.
 */
function copyOrder(order: DemoOrder): DemoOrder {
  return { ...order, customer: order.customer ? { ...order.customer } : null };
}
