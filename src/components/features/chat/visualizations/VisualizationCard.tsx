'use client'

/**
 * VisualizationCard - renders a validated VizSpec inside a chat message.
 *
 * Boundary rules:
 *  - the spec is untrusted (LLM-built, persisted in old messages) → parseVizSpec
 *    decides; an unparseable spec renders NOTHING rather than a broken chart.
 *  - recharts is ~100kb - loaded lazily so chats without charts pay nothing.
 */

import dynamic from 'next/dynamic'
import { BarChart3, LineChart as LineIcon, PieChart as PieIcon, Table2, Gauge, Network } from 'lucide-react'
import { parseVizSpec, type VizSpec } from './types'
import { KpiCards } from './KpiCards'
import { DataTable } from './DataTable'

const ChartSkeleton = () => (
  <div className="h-48 w-full animate-pulse rounded-[10px] bg-[#F4F4F5]" />
)

const BarViz = dynamic(() => import('./Charts').then(m => m.BarViz), { ssr: false, loading: ChartSkeleton })
const PieViz = dynamic(() => import('./Charts').then(m => m.PieViz), { ssr: false, loading: ChartSkeleton })
const LineViz = dynamic(() => import('./Charts').then(m => m.LineViz), { ssr: false, loading: ChartSkeleton })
const OrgChart = dynamic(() => import('./OrgChart').then(m => m.OrgChart), { ssr: false, loading: ChartSkeleton })

const KIND_ICON = {
  kpi_cards: Gauge,
  table: Table2,
  bar: BarChart3,
  pie: PieIcon,
  line: LineIcon,
  org_chart: Network,
} as const

function VizBody({ spec }: { spec: VizSpec }) {
  switch (spec.kind) {
    case 'kpi_cards':
      return <KpiCards items={spec.items} />
    case 'table':
      return <DataTable columns={spec.columns} rows={spec.rows} />
    case 'bar':
      return <BarViz data={spec.data} unit={spec.unit} />
    case 'pie':
      return <PieViz data={spec.data} unit={spec.unit} />
    case 'line':
      return <LineViz series={spec.series} unit={spec.unit} />
    case 'org_chart':
      return <OrgChart nodes={spec.nodes} edges={spec.edges} />
  }
}

export function VisualizationCard({ spec: rawSpec }: { spec: unknown }) {
  const spec = parseVizSpec(rawSpec)
  if (!spec) return null

  const Icon = KIND_ICON[spec.kind]
  // An org chart is a wide tree - give it the full message column; charts stay compact.
  const widthCls = spec.kind === 'org_chart' ? 'w-full' : 'max-w-xl'
  return (
    <div className={`${widthCls} rounded-[14px] border-[1.5px] border-[#E8E8EC] bg-white p-4`}>
      <div className="mb-3 flex items-start gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#F5F3FF]">
          <Icon size={14} className="text-[#7C3AED]" strokeWidth={2.2} />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-bold tracking-[-0.2px] text-[#0D0D0D]">{spec.title}</p>
          {spec.subtitle && (
            <p className="mt-0.5 text-[11.5px] leading-snug text-[#72727E]">{spec.subtitle}</p>
          )}
        </div>
      </div>
      <VizBody spec={spec} />
    </div>
  )
}
