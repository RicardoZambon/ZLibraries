import { SearchActionGroup, SearchActionItem, SearchActionQuery, SearchActionScope } from '@zambon-dev/ui/library';

/** Records a real app would find through its API. */
export const RECORDS: SearchActionItem[] = [
  {
    id: 'p-1043',
    label: 'Harbor Expansion',
    description: 'Project · PRJ-1043',
    icon: 'fa-solid fa-folder-open',
    kind: 'record',
  },
  {
    id: 'c-118',
    label: 'Harbor dredging contract',
    description: 'Contract · CT-118',
    icon: 'fa-solid fa-file-contract',
    kind: 'record',
  },
  {
    id: 'p-0988',
    label: 'North Bridge renewal',
    description: 'Project · PRJ-0988',
    icon: 'fa-solid fa-folder-open',
    kind: 'record',
  },
  {
    id: 'p-1102',
    label: 'Port access road',
    description: 'Project · PRJ-1102',
    icon: 'fa-solid fa-folder-open',
    kind: 'record',
  },
  { id: 'r-2026', label: 'Budget 2026', description: 'Report', icon: 'fa-solid fa-chart-column', kind: 'record' },
];

/** Commands the app can run. One needs a selected record, so it is shown disabled with the reason. */
export const ACTIONS: SearchActionItem[] = [
  { id: 'new-project', label: 'New project', icon: 'fa-solid fa-plus', shortcut: 'Alt N', kind: 'action' },
  { id: 'import', label: 'Import projects', icon: 'fa-solid fa-upload', kind: 'action' },
  { id: 'export', label: 'Export selected to Excel', icon: 'fa-solid fa-download', shortcut: 'Ctrl E', kind: 'action' },
  {
    id: 'export-review',
    label: 'Export and send for review',
    description: 'Needs one selected record',
    icon: 'fa-solid fa-paper-plane',
    kind: 'action',
    disabled: true,
  },
  { id: 'go-reports', label: 'Go to Reports', icon: 'fa-solid fa-chart-column', shortcut: 'G R', kind: 'action' },
];

/** What the user opened lately. */
export const RECENT: SearchActionItem[] = [
  {
    id: 'p-1043',
    label: 'Harbor Expansion',
    description: 'Project · PRJ-1043',
    icon: 'fa-solid fa-clock-rotate-left',
    meta: '2 h ago',
    kind: 'recent',
  },
  {
    id: 'r-2026',
    label: 'Budget 2026',
    description: 'Report',
    icon: 'fa-solid fa-clock-rotate-left',
    meta: 'Yesterday',
    kind: 'recent',
  },
];

/** Typing `>` first limits the search to actions. */
export const SCOPES: SearchActionScope[] = [
  { id: 'records', label: 'Records' },
  { id: 'actions', label: 'Actions', prefix: '>', icon: 'fa-solid fa-bolt' },
];

const matches = (item: SearchActionItem, query: string): boolean =>
  item.label.toLowerCase().includes(query.toLowerCase());

/**
 * Answers a query the way an app would: recent and suggested items for an empty field, and the
 * matches grouped by kind otherwise. A real app calls its API for the records.
 */
export function searchCatalogue({ query, scopeId }: SearchActionQuery): SearchActionGroup[] {
  if (!query) {
    return scopeId === 'actions'
      ? [{ id: 'actions', label: 'Actions', items: ACTIONS }]
      : [
          { id: 'recent', label: 'Recent', items: RECENT },
          { id: 'actions', label: 'Suggested actions', items: ACTIONS.slice(0, 3) },
        ];
  }

  const groups: SearchActionGroup[] = [];
  if (scopeId === null || scopeId === 'records') {
    groups.push({
      id: 'records',
      label: 'Records',
      items: RECORDS.filter((item: SearchActionItem) => matches(item, query)),
    });
  }
  if (scopeId === null || scopeId === 'actions') {
    groups.push({
      id: 'actions',
      label: 'Actions',
      items: ACTIONS.filter((item: SearchActionItem) => matches(item, query)),
    });
  }
  if (scopeId === null) {
    groups.push({
      id: 'recent',
      label: 'Recent',
      items: RECENT.filter((item: SearchActionItem) => matches(item, query)),
    });
  }
  return groups;
}
