import { lazy, type ComponentType } from 'react';

/**
 * `React.lazy` for a named export. Used instead of TanStack's `lazyRouteComponent`,
 * which skips `use()` once loaded and triggers React 19's conditional-use() error.
 */
export function lazyNamed<K extends string, P extends object>(
  importer: () => Promise<Record<K, ComponentType<P>>>,
  name: K,
) {
  return lazy(() => importer().then((mod) => ({ default: mod[name] })));
}
