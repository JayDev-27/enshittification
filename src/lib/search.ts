import { categories, type Category, type Severity, type Status } from '#lib/data/types.ts';

export interface Index {
  services: { id: string; name: string; owner: string; count: number }[];
  companies: { id: string; name: string; count: number }[];
  changes: {
    path: string;
    service: string;
    kind: Category;
    severity: Severity;
    status: Status;
    title: string;
  }[];
}

/** Loads the search index once, and tries again on the next call if that fails */
export function createSearchIndexLoader(
  onIndex: (index: Index) => void,
  request = () => fetch('/search.json')
) {
  let loading: Promise<void> | undefined;
  return () =>
    (loading ??= request()
      .then((response) => {
        if (!response.ok) throw new Error('Search index unavailable');
        return response.json();
      })
      .then(onIndex)
      .catch(() => {
        loading = undefined;
      }));
}

export interface Hit {
  id: string;
  href: string;
  label: string;
  meta?: string;
  kind?: Category;
  severity?: Severity;
  status?: Status;
}

export interface Group {
  name: string;
  total: number;
  options: Hit[];
}

export const wallSearch = (query: string) => `/the-wall?q=${encodeURIComponent(query.trim())}`;

/** How well some text matches: 3 at its start, 2 at a word start, 1 anywhere, 0 not at all */
function score(text: string, query: string) {
  const at = text.toLowerCase().indexOf(query);
  if (at < 0) return 0;
  if (at === 0) return 3;
  return /[\s(+'-]/.test(text[at - 1]) ? 2 : 1;
}

function best<T>(items: T[], text: (item: T) => string, query: string) {
  return items
    .map((item) => ({ item, rank: score(text(item), query) }))
    .filter(({ rank }) => rank)
    .sort((a, b) => b.rank - a.rank)
    .map(({ item }) => item);
}

const group = (name: string, hits: Hit[], limit: number): Group => ({
  name,
  total: hits.length,
  options: hits.slice(0, limit)
});

/** Everything that matches a query, grouped and cut down for a dropdown */
export function find(index: Index, raw: string): Group[] {
  const query = raw.trim().toLowerCase();
  if (!query) return [];
  const kinds = best(Object.entries(categories), ([, name]) => name, query);
  const groups = [
    group(
      'Services',
      best(index.services, ({ name }) => name, query).map(({ id, name, owner, count }) => ({
        id: `s:${id}`,
        href: `/${id}`,
        label: name,
        meta: `${owner} · ${count}`
      })),
      5
    ),
    group(
      'Owners',
      best(index.companies, ({ name }) => name, query).map(({ id, name, count }) => ({
        id: `c:${id}`,
        href: `/company/${id}`,
        label: name,
        meta: String(count)
      })),
      3
    ),
    group(
      'Kinds',
      kinds.map(([kind, name]) => ({
        id: `k:${kind}`,
        href: `/category/${kind}`,
        label: name,
        kind: kind as Category
      })),
      2
    ),
    group(
      'Changes',
      best(index.changes, ({ service, title }) => `${service} ${title}`, query).map(
        ({ path, service, title, kind, severity, status }) => ({
          id: `x:${path}`,
          href: path,
          label: title,
          meta: service,
          kind,
          severity,
          status
        })
      ),
      6
    )
  ].filter(({ total }) => total);
  const all = { id: 'all', href: wallSearch(raw), label: `Everything matching "${raw.trim()}"` };
  return [...groups, group('All', [all], 1)];
}
