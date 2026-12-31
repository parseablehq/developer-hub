import type { Item, Node } from 'fumadocs-core/page-tree';
import navigation from './docs-navigation.json';

interface NavigationEntry {
  name: string;
  url?: string;
  hidden?: boolean;
  children?: NavigationEntry[];
}

export function organizeDocs(nodes: Node[]): Node[] {
  const pages = new Map<string, Item>();

  function indexPages(items: Node[]) {
    for (const item of items) {
      if (item.type === 'page') pages.set(item.url, item);
      if (item.type === 'folder') {
        if (item.index) pages.set(item.index.url, item.index);
        indexPages(item.children);
      }
    }
  }
  indexPages(nodes);

  const moved = new Set<string>();
  function build(entries: NavigationEntry[], parent: string): Node[] {
    return entries.flatMap((entry, position): Node[] => {
      const id = parent + '/' + position;
      const page = entry.url ? pages.get(entry.url) : undefined;
      const index = page && { ...page, name: entry.name };
      if (page) moved.add(page.url);
      const children = build(entry.children ?? [], id);
      // Hidden pages still count as assigned so they stay out of References.
      if (entry.hidden) return [];
      if (children.length) {
        return [{ $id: id, type: 'folder', name: entry.name, icon: index?.icon, index, children }];
      }
      return index ? [index] : [];
    });
  }

  function remaining(items: Node[]): Node[] {
    return items.flatMap((item): Node[] => {
      if (item.type === 'separator') return [];
      if (item.type === 'page') return moved.has(item.url) ? [] : [item];
      const index = item.index && !moved.has(item.index.url) ? item.index : undefined;
      const children = remaining(item.children);
      return index || children.length ? [{ ...item, index, children }] : [];
    });
  }

  const sections = build(navigation, 'docs-navigation');
  const configuration = pages.get('/self-hosted/configuration');
  if (configuration) moved.add(configuration.url);
  const reference = remaining(nodes);
  if (configuration) reference.unshift(configuration);
  return reference.length
    ? [...sections, { $id: 'docs-navigation/reference', type: 'folder', name: 'References', children: reference }]
    : sections;
}
