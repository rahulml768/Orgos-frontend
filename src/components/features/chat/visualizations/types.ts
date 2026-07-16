/**
 * Visualization spec types + runtime validation.
 *
 * The backend normalizes Alex's tool output into these canonical shapes
 * (app/agents/visualization.py is the source of truth). The frontend still
 * re-validates at the boundary: a spec travels through chat metadata and old
 * messages may carry specs from earlier schema versions — a stale or mangled
 * spec must degrade gracefully (→ table if tabular, else nothing), never crash
 * the message list.
 */

export interface KpiItem {
  label: string
  value: string
  delta?: string
  hint?: string
}

export interface LabelValue {
  label: string
  value: number
}

export interface LinePoint {
  x: string
  y: number
}

export interface LineSeries {
  name: string
  points: LinePoint[]
}

export type OrgNodeKind = 'company' | 'department' | 'director' | 'manager' | 'specialist'

export interface OrgNode {
  id: string
  label: string
  sublabel?: string
  kind: OrgNodeKind
}

export interface OrgEdge {
  source: string
  target: string
}

export type VizSpec =
  | { kind: 'kpi_cards'; title: string; subtitle?: string; items: KpiItem[] }
  | { kind: 'table'; title: string; subtitle?: string; columns: string[]; rows: string[][] }
  | { kind: 'bar'; title: string; subtitle?: string; unit?: string; data: LabelValue[] }
  | { kind: 'pie'; title: string; subtitle?: string; unit?: string; data: LabelValue[] }
  | { kind: 'line'; title: string; subtitle?: string; unit?: string; series: LineSeries[] }
  | { kind: 'org_chart'; title: string; subtitle?: string; nodes: OrgNode[]; edges: OrgEdge[] }

/**
 * Categorical series palette — fixed order, never cycled.
 *
 * The ORDER is the colorblind-safety mechanism, not cosmetics: it was derived by
 * enumerating orderings for the maximum minimum adjacent-pair ΔE under CVD, and
 * validated (worst adjacent pair ΔE 24.2, target ≥12). Cards render on a fixed
 * white surface, so only the light steps are needed. Do not reorder or hand-pick
 * replacements without re-running the palette validator.
 */
export const VIZ_COLORS = [
  '#2a78d6', '#1baf7a', '#eda100', '#008300', '#4a3aa7', '#e34948', '#e87ba4', '#eb6834',
] as const

const str = (v: unknown): string => (typeof v === 'string' ? v : v == null ? '' : String(v))
const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : null
}

function labelValues(raw: unknown, max: number): LabelValue[] {
  if (!Array.isArray(raw)) return []
  const out: LabelValue[] = []
  for (const row of raw.slice(0, max)) {
    if (typeof row !== 'object' || row === null) continue
    const r = row as Record<string, unknown>
    const value = num(r.value)
    const label = str(r.label)
    if (label && value !== null) out.push({ label, value })
  }
  return out
}

/**
 * Validate an untrusted spec into a renderable VizSpec, or null.
 * Coerces where safe, drops what it can't fix — partial data renders partially.
 */
export function parseVizSpec(raw: unknown): VizSpec | null {
  if (typeof raw !== 'object' || raw === null) return null
  const s = raw as Record<string, unknown>
  const title = str(s.title).trim()
  const subtitle = str(s.subtitle).trim() || undefined
  const unit = str(s.unit).trim() || undefined
  if (!title) return null

  switch (s.kind) {
    case 'kpi_cards': {
      if (!Array.isArray(s.items)) return null
      const items: KpiItem[] = []
      for (const row of s.items.slice(0, 8)) {
        if (typeof row !== 'object' || row === null) continue
        const r = row as Record<string, unknown>
        const label = str(r.label).trim()
        const value = str(r.value).trim()
        if (!label || !value) continue
        items.push({
          label,
          value,
          delta: str(r.delta).trim() || undefined,
          hint: str(r.hint).trim() || undefined,
        })
      }
      return items.length > 0 ? { kind: 'kpi_cards', title, subtitle, items } : null
    }
    case 'table': {
      if (!Array.isArray(s.columns) || !Array.isArray(s.rows)) return null
      const columns = s.columns.map(str).filter(Boolean).slice(0, 8)
      if (columns.length === 0) return null
      const rows: string[][] = []
      for (const row of s.rows.slice(0, 30)) {
        if (!Array.isArray(row)) continue
        const cells = row.slice(0, columns.length).map(str)
        while (cells.length < columns.length) cells.push('')
        if (cells.some(c => c !== '')) rows.push(cells)
      }
      return rows.length > 0 ? { kind: 'table', title, subtitle, columns, rows } : null
    }
    case 'bar': {
      const data = labelValues(s.data, 20)
      return data.length > 0 ? { kind: 'bar', title, subtitle, unit, data } : null
    }
    case 'pie': {
      const data = labelValues(s.data, 8).filter(d => d.value > 0)
      return data.length > 0 ? { kind: 'pie', title, subtitle, unit, data } : null
    }
    case 'org_chart': {
      if (!Array.isArray(s.nodes) || !Array.isArray(s.edges)) return null
      const kinds: OrgNodeKind[] = ['company', 'department', 'director', 'manager', 'specialist']
      const nodes: OrgNode[] = []
      const seen = new Set<string>()
      for (const raw of s.nodes.slice(0, 60)) {
        if (typeof raw !== 'object' || raw === null) continue
        const n = raw as Record<string, unknown>
        const id = str(n.id).trim()
        const label = str(n.label).trim()
        if (!id || !label || seen.has(id)) continue
        seen.add(id)
        const kind = kinds.includes(n.kind as OrgNodeKind) ? (n.kind as OrgNodeKind) : 'specialist'
        nodes.push({ id, label, kind, sublabel: str(n.sublabel).trim() || undefined })
      }
      if (nodes.length === 0) return null
      // Keep only edges whose endpoints both exist — a dangling edge crashes layout.
      const edges: OrgEdge[] = []
      for (const raw of s.edges.slice(0, 120)) {
        if (typeof raw !== 'object' || raw === null) continue
        const e = raw as Record<string, unknown>
        const source = str(e.source).trim()
        const target = str(e.target).trim()
        if (seen.has(source) && seen.has(target) && source !== target) {
          edges.push({ source, target })
        }
      }
      return { kind: 'org_chart', title, subtitle, nodes, edges }
    }
    case 'line': {
      if (!Array.isArray(s.series)) return null
      const series: LineSeries[] = []
      for (const raw of s.series.slice(0, 4)) {
        if (typeof raw !== 'object' || raw === null) continue
        const r = raw as Record<string, unknown>
        if (!Array.isArray(r.points)) continue
        const points: LinePoint[] = []
        for (const p of r.points.slice(0, 60)) {
          if (typeof p !== 'object' || p === null) continue
          const pt = p as Record<string, unknown>
          const y = num(pt.y)
          const x = str(pt.x)
          if (x && y !== null) points.push({ x, y })
        }
        if (points.length >= 2) series.push({ name: str(r.name) || 'value', points })
      }
      return series.length > 0 ? { kind: 'line', title, subtitle, unit, series } : null
    }
    default:
      return null
  }
}

/** Compact number for axes/tooltips: 1,200 → 1.2k; 3,400,000 → 3.4M. */
export function compactNumber(n: number): string {
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M`
  if (abs >= 1_000) return `${(n / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}
