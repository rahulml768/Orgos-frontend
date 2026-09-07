'use client'

/**
 * Recharts wrappers for bar / pie / line, styled to the Zavorik AI design system.
 * Kept in one module so the (heavy) recharts import stays behind the single
 * lazy boundary in VisualizationCard.
 */

import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { VIZ_COLORS, compactNumber, type LabelValue, type LineSeries } from './types'

const AXIS_TICK = { fontSize: 11, fill: '#9CA3AF' } as const
const TOOLTIP_STYLE = {
  borderRadius: 10,
  border: '1px solid #E8E8EC',
  boxShadow: '0 4px 16px rgba(0,0,0,.06)',
  fontSize: 12,
  padding: '8px 10px',
} as const

const fmt = (unit?: string) => (v: number | string) => {
  const n = typeof v === 'number' ? v : Number(v)
  if (!Number.isFinite(n)) return String(v)
  const s = compactNumber(n)
  if (!unit) return s
  return unit === '$' || unit === '₹' || unit === '€' || unit === '£' ? `${unit}${s}` : `${s}${unit}`
}

export function BarViz({ data, unit }: { data: LabelValue[]; unit?: string }) {
  const f = fmt(unit)
  // Long category labels read better horizontally (bars go sideways).
  const horizontal = data.some(d => d.label.length > 14) || data.length > 8
  const height = horizontal ? Math.max(160, data.length * 34 + 40) : 220
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout={horizontal ? 'vertical' : 'horizontal'}
        margin={{ top: 4, right: 8, bottom: 0, left: horizontal ? 8 : -12 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#F1F1F3" horizontal={!horizontal} vertical={horizontal} />
        {horizontal ? (
          <>
            <XAxis type="number" tick={AXIS_TICK} tickFormatter={f} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="label" tick={AXIS_TICK} width={120} axisLine={false} tickLine={false} />
          </>
        ) : (
          <>
            <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} interval={0} />
            <YAxis tick={AXIS_TICK} tickFormatter={f} axisLine={false} tickLine={false} />
          </>
        )}
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [f(v as number), '']} cursor={{ fill: '#F4F4F5' }} />
        <Bar dataKey="value" radius={[5, 5, 5, 5]} maxBarSize={28} isAnimationActive={false}>
          {data.map((_, i) => (
            <Cell key={i} fill={VIZ_COLORS[i % VIZ_COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function PieViz({ data, unit, height = 190 }: { data: LabelValue[]; unit?: string; height?: number }) {
  const f = fmt(unit)
  const total = data.reduce((s, d) => s + d.value, 0)
  const outer = Math.round(height * 0.4)
  const inner = Math.round(outer * 0.62)
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row">
      <ResponsiveContainer width="100%" height={height} className="max-w-56">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="label"
            innerRadius={inner}
            outerRadius={outer}
            paddingAngle={2}
            strokeWidth={0}
            isAnimationActive={false}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={VIZ_COLORS[i % VIZ_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [f(v as number), '']} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="w-full min-w-0 flex-1 space-y-1.5">
        {data.map((d, i) => (
          <li key={i} className="flex items-center gap-2 text-[12px]">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
              style={{ backgroundColor: VIZ_COLORS[i % VIZ_COLORS.length] }}
            />
            <span className="min-w-0 flex-1 truncate text-[#3F3F46]">{d.label}</span>
            <span className="shrink-0 font-semibold text-[#0D0D0D]">{f(d.value)}</span>
            <span className="w-10 shrink-0 text-right text-[11px] text-[#A1A1AA]">
              {total > 0 ? `${Math.round((d.value / total) * 100)}%` : ''}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function LineViz({ series, unit, height = 220 }: { series: LineSeries[]; unit?: string; height?: number }) {
  const f = fmt(unit)
  // Recharts wants row-per-x data; merge the series on their x values,
  // preserving first-seen order (they're usually time-ordered already).
  const xs: string[] = []
  const seen = new Set<string>()
  for (const s of series) {
    for (const p of s.points) {
      if (!seen.has(p.x)) {
        seen.add(p.x)
        xs.push(p.x)
      }
    }
  }
  const rows = xs.map(x => {
    const row: Record<string, string | number> = { x }
    for (const s of series) {
      const pt = s.points.find(p => p.x === x)
      if (pt) row[s.name] = pt.y
    }
    return row
  })
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={rows} margin={{ top: 4, right: 8, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#F1F1F3" vertical={false} />
        <XAxis dataKey="x" tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_TICK} tickFormatter={f} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [f(v as number), '']} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
        {series.map((s, i) => (
          <Line
            key={s.name}
            type="monotone"
            dataKey={s.name}
            stroke={VIZ_COLORS[i % VIZ_COLORS.length]}
            strokeWidth={2}
            dot={{ r: 2.5, strokeWidth: 0, fill: VIZ_COLORS[i % VIZ_COLORS.length] }}
            activeDot={{ r: 4 }}
            connectNulls
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}
