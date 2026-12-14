/** One row in the results of a `lib-search-action`: a record to open or an action to run. */
export interface SearchActionItem {
  /** Unique within its group. Used for the option's DOM id and for tracking. */
  id: string;
  /** The main text. The part that matches the query is shown in bold and underlined. */
  label: string;
  /** A second, smaller line under the label, such as the record type and code. */
  description?: string;
  /** Font Awesome classes for a leading icon, e.g. `fa-solid fa-folder-open`. Hidden from screen readers. */
  icon?: string;
  /** Short text at the end of the row, such as "2 h ago". */
  meta?: string;
  /** A key combination shown at the end of the row, such as `Ctrl E`. Display only: the app binds it. */
  shortcut?: string;
  /** What the item is, such as `record`, `action` or `recent`. The component does not read it; the app does. */
  kind?: string;
  /** Shown, but skipped by the arrow keys and not selectable. Say why in `description`. */
  disabled?: boolean;
  /** Anything the app wants back in `itemSelect`. */
  data?: unknown;
}

/** A labelled block of results, such as Records, Actions or Recent. */
export interface SearchActionGroup {
  /** Unique among the groups. */
  id: string;
  /** The heading shown above the group and read as the group's name. */
  label: string;
  /** The rows. The component shows them in this order and does not filter them. */
  items: SearchActionItem[];
  /** The group is still loading. It shows placeholder rows and "Searching" until it is cleared. */
  loading?: boolean;
  /** How many results exist in all. When it is more than the rows shown, the heading says how many more. */
  total?: number;
}

/** A filter the user can put on the search, such as "Actions only". */
export interface SearchActionScope {
  /** Unique among the scopes. Sent back in `queryChange` and `scopeChange`. */
  id: string;
  /** The chip text, such as "Actions". */
  label: string;
  /** A count shown on the chip. */
  count?: number;
  /**
   * A character that turns the scope on when typed first in an empty field, such as `>` for
   * actions. Backspace in the empty field turns it off again.
   *
   * The scope chips are not in the Tab order, so give every scope a prefix: it is the only way to
   * reach a scope from the keyboard.
   */
  prefix?: string;
  /** Font Awesome classes for the icon the field shows while the scope is on. */
  icon?: string;
}

/** What `queryChange` sends: the text to search for and the scope it is limited to. */
export interface SearchActionQuery {
  /** The trimmed query. Empty when the field was cleared. */
  query: string;
  /** The active scope's id, or `null` for all. */
  scopeId: string | null;
}

/** What `itemSelect` sends. */
export interface SearchActionSelection {
  /** The chosen row. */
  item: SearchActionItem;
  /** The id of the group the row is in. */
  groupId: string;
  /** The user asked for a new tab: Ctrl+Enter, ⌘+Enter, or a Ctrl/⌘ click. */
  newTab: boolean;
}

/**
 * Every text the component shows or announces, except the placeholder and the accessible name,
 * with English defaults. Pass translated values through the `labels` input; a key you leave out
 * keeps its default.
 */
export interface SearchActionLabels {
  /** The "all results" scope chip. */
  allScope: string;
  /** Accessible name of the row of scope chips. */
  scopes: string;
  /** Accessible name of the back button that closes the full-screen sheet. */
  close: string;
  /** Announced, and shown in a loading group's heading, while results load. */
  searching: string;
  /** Announced when the results arrive. */
  resultCount: (count: number) => string;
  /** Heading of the no-results block, and what is announced. */
  noResults: (query: string) => string;
  /** Second line of the no-results block. */
  noResultsHint: string;
  /** Note in a group heading when the group has more results than it shows. */
  more: (hidden: number) => string;
  /** Footer hint for the arrow keys. */
  hintMove: string;
  /** Footer hint for Enter. */
  hintSelect: string;
  /** Footer hint for Ctrl+Enter. */
  hintNewTab: string;
  /** Footer hint for Tab. */
  hintNextGroup: string;
  /** Footer hint for a scope prefix, such as "Type > for Actions". */
  hintPrefix: (prefix: string, scopeLabel: string) => string;
}

/** The English texts `lib-search-action` uses for any key `labels` leaves out. */
export const SEARCH_ACTION_DEFAULT_LABELS: SearchActionLabels = {
  allScope: 'All',
  scopes: 'Search scope',
  close: 'Close search',
  searching: 'Searching…',
  resultCount: (count: number): string => (count === 1 ? '1 result' : `${count} results`),
  noResults: (query: string): string => `No results for “${query}”`,
  noResultsHint: 'Check the spelling or try other words.',
  more: (hidden: number): string => `+${hidden} more`,
  hintMove: 'move',
  hintSelect: 'open',
  hintNewTab: 'new tab',
  hintNextGroup: 'next group',
  hintPrefix: (prefix: string, scopeLabel: string): string => `Type ${prefix} for ${scopeLabel}`,
};
