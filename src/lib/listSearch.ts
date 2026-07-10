/** Client-side list search — true when query empty or any field matches. */
export function matchSearch(q: string, ...fields: (string | null | undefined)[]): boolean {
  const needle = q.trim().toLowerCase()
  if (!needle) return true
  return fields.some(f => (f ?? '').toLowerCase().includes(needle))
}
