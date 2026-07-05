/**
 * Tiny in-memory stale-while-revalidate cache for dashboard pages.
 *
 * Problem: every page fetched all its data from scratch on each mount, so every
 * sidebar navigation showed a full-page spinner. Pattern here: hydrate state from
 * the cache instantly (no spinner) and refresh in the background.
 *
 * Usage in a page:
 *   const CK = `departments:${workspaceId}`
 *   const cached = getPageCache<MyData>(CK)
 *   const [data, setData] = useState(cached ?? empty)
 *   const [loading, setLoading] = useState(!cached)   // spinner only on first ever visit
 *   ... after fetch: setPageCache(CK, data)
 *
 * Lives for the browser session only (module scope) — a hard refresh starts clean.
 */

const cache = new Map<string, unknown>()

export function getPageCache<T>(key: string): T | undefined {
  return cache.get(key) as T | undefined
}

export function setPageCache<T>(key: string, data: T): void {
  cache.set(key, data)
}

/** Clear everything (e.g. on sign-out / workspace switch) or by key prefix. */
export function clearPageCache(prefix?: string): void {
  if (!prefix) {
    cache.clear()
    return
  }
  for (const k of cache.keys()) {
    if (k.startsWith(prefix)) cache.delete(k)
  }
}
