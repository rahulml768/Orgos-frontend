'use client'

/**
 * The dashboard's Analytics tab: the website, from the Google sources the founder connected.
 *
 * It replaced charts of the team's own task counts, which said nothing about the business.
 * Every figure here is read from Google Analytics or Search Console; a source that is not
 * connected - or connected to the wrong site - says what to do instead of showing zeros.
 */

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Globe, Plug, Search } from 'lucide-react'
import { LineViz } from '@/components/features/chat/visualizations/Charts'
import { GoogleAnalyticsMark, SearchConsoleMark } from '@/components/brand/logos'
import { useSiteAnalytics } from '@/hooks/useHome'
import { ROUTES } from '@/lib/constants'
import type { SiteAnalytics } from '@/lib/api/dashboard.api'
import { Panel, Segmented } from './parts'
import { AiVisibilityPanel } from './AiVisibilityPanel'

export type Days = '7' | '28'

const fmt = (n: number) => n.toLocaleString('en-US')

/** "20261125" or "2026-11-25" -> "25 Nov". */
function day(d: string): string {
  const iso = d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : d
  const t = new Date(`${iso}T00:00:00`)
  return Number.isNaN(t.getTime()) ? d : t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

/** Change against the previous period. Lower is better for search position. */
function Delta({ now, before, lowerIsBetter = false }: { now?: number | null; before?: number | null; lowerIsBetter?: boolean }) {
  if (now == null || before == null || before === 0) return null
  const pct = Math.round(((now - before) / before) * 100)
  if (pct === 0) return <span className="text-[11px] font-semibold text-[var(--orgos-text-muted)]">no change</span>
  const good = lowerIsBetter ? pct < 0 : pct > 0
  const Icon = pct > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${good ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
      <Icon size={12} aria-hidden="true" />{Math.abs(pct)}%
    </span>
  )
}

function Tile({ label, value, delta, source, missing }: {
  label: string; value?: string; delta?: ReactNode; source: ReactNode; missing?: ReactNode
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft">
      <p className="text-[12px] font-semibold text-[var(--orgos-text-secondary)]">{label}</p>
      {value != null ? (
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-heading text-[28px] leading-none tracking-[-0.03em] text-[var(--orgos-text)]">{value}</span>
          {delta}
        </div>
      ) : (
        <p className="mt-1.5 font-heading text-[28px] leading-none text-[var(--orgos-text-muted)]">-</p>
      )}
      <p className="mt-2 truncate text-[11px] text-[var(--orgos-text-muted)]">{missing ?? source}</p>
    </div>
  )
}

function ConnectLink({ label }: { label: string }) {
  return (
    <Link href={ROUTES.INTEGRATIONS} className="inline-flex items-center gap-1 font-semibold text-[#5B3DF5] hover:underline">
      <Plug size={11} aria-hidden="true" /> {label}
    </Link>
  )
}

/** A ranked list with a bar under each row's share of the top value. */
function RankList({ rows, unit, empty }: { rows: { label: string; value: number; extra?: string }[]; unit: string; empty: string }) {
  if (rows.length === 0) return <p className="py-6 text-center text-[12.5px] text-[var(--orgos-text-muted)]">{empty}</p>
  const top = Math.max(...rows.map(r => r.value), 1)
  return (
    <ul className="space-y-2.5">
      {rows.slice(0, 8).map(r => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="min-w-0 truncate text-[var(--orgos-text)]" title={r.label}>{r.label}</span>
            <span className="shrink-0 tabular-nums text-[var(--orgos-text-secondary)]">
              {fmt(r.value)} <span className="text-[11px] text-[var(--orgos-text-muted)]">{unit}</span>
              {r.extra && <span className="ml-2 text-[11px] text-[var(--orgos-text-muted)]">{r.extra}</span>}
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-[var(--orgos-surface-subtle)]">
            <div className="h-1.5 rounded-full bg-[#8B5CF6]" style={{ width: `${Math.max(4, (r.value / top) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="inline-flex shrink-0 rounded-full border border-[var(--orgos-border)] bg-[var(--orgos-surface-subtle)] p-0.5">
      {options.map(o => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={`whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-semibold transition ${
            value === o.value ? 'bg-[var(--orgos-surface)] text-[var(--orgos-text)] shadow-sm' : 'text-[var(--orgos-text-secondary)]'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

// The page's own shapes while Google answers - white cards like the ones that will replace them.
// Grey bars drawn straight on the canvas were the same colour as it, and the tab read as empty.
function AnalyticsSkeleton() {
  const bar = 'animate-pulse rounded bg-[#ece6dc]'
  const card = 'rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-4 shadow-soft sm:p-5'
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading website analytics">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className={card}>
            <div className={`${bar} h-3 w-20`} /><div className={`${bar} mt-3 h-7 w-16`} /><div className={`${bar} mt-3 h-2.5 w-24`} />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className={card}><div className={`${bar} h-3.5 w-28`} /><div className={`${bar} mt-4 h-44 w-full`} /></div>
        <div className={card}><div className={`${bar} h-3.5 w-20`} /><div className={`${bar} mt-4 h-10 w-14`} /><div className={`${bar} mt-4 h-24 w-full`} /></div>
      </div>
      <p className="text-center text-[12px] text-[var(--orgos-text-muted)]">Reading Google Analytics and Search Console…</p>
    </div>
  )
}

function SourceNotice({ data }: { data: SiteAnalytics }) {
  const notes = [
    data.ga4.connected && data.ga4.error ? { icon: <GoogleAnalyticsMark size={15} />, text: data.ga4.error } : null,
    data.gsc.connected && data.gsc.error ? { icon: <SearchConsoleMark size={15} />, text: data.gsc.error } : null,
  ].filter(Boolean) as { icon: ReactNode; text: string }[]
  if (notes.length === 0) return null
  return (
    <div className="space-y-2">
      {notes.map(n => (
        <div key={n.text} className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12.5px] text-amber-900">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
          <span className="flex items-start gap-1.5">{n.icon}<span>{n.text}</span></span>
        </div>
      ))}
    </div>
  )
}

/** The main column of the Analytics tab. The period is the page's, shared with `AnalyticsRail`. */
export function AnalyticsTab({ days, onDays }: { days: Days; onDays: (d: Days) => void }) {
  const [sources, setSources] = useState<'channels' | 'sites'>('channels')
  const [pages, setPages] = useState<'landing' | 'queries'>('landing')
  const q = useSiteAnalytics(Number(days))
  const d = q.data
  const ga = d?.ga4
  const gs = d?.gsc
  const gaOk = !!ga?.totals
  const gsOk = !!gs?.totals
  const gaMissing = !ga?.connected ? <ConnectLink label="Connect Google Analytics" /> : ga?.error ? 'Needs a fix - see above' : undefined
  const gsMissing = !gs?.connected ? <ConnectLink label="Connect Search Console" /> : gs?.error ? 'Needs a fix - see above' : undefined
  const gaSource = <span className="inline-flex items-center gap-1"><GoogleAnalyticsMark size={11} /> Google Analytics</span>
  const gsSource = <span className="inline-flex items-center gap-1"><SearchConsoleMark size={11} /> Search Console</span>

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold tracking-[-0.01em] text-[var(--orgos-text)]">Website analytics</h2>
          <p className="truncate text-[12px] text-[var(--orgos-text-muted)]">
            {d?.website ? d.website.replace(/^https?:\/\//, '') : 'Your website'} · last {days} days compared with the {days} before
          </p>
        </div>
        <Segmented<Days> label="Period" value={days} onChange={onDays}
          options={[{ value: '7', label: '7 days' }, { value: '28', label: '28 days' }]} />
      </div>

      {/* No data yet covers a query still waiting on sign-in too - `isLoading` is only true
          while a fetch runs, so the tab used to sit blank until it started. */}
      {!d && !q.isError ? <AnalyticsSkeleton /> : q.isError ? (
        <p className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-[13px] text-red-600">
          Could not load analytics right now. <button type="button" onClick={() => void q.refetch()} className="underline">Try again</button>
        </p>
      ) : d && (
        <>
          <SourceNotice data={d} />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile label="Visitors" source={gaSource} missing={gaMissing}
              value={gaOk ? fmt(ga!.totals!.visitors) : undefined}
              delta={<Delta now={ga?.totals?.visitors} before={ga?.previous?.visitors} />} />
            <Tile label="Key events" source={gaSource} missing={gaMissing}
              value={gaOk ? fmt(ga!.totals!.key_events) : undefined}
              delta={<Delta now={ga?.totals?.key_events} before={ga?.previous?.key_events} />} />
            <Tile label="Search clicks" source={gsSource} missing={gsMissing}
              value={gsOk ? fmt(gs!.totals!.clicks) : undefined}
              delta={<Delta now={gs?.totals?.clicks} before={gs?.previous?.clicks} />} />
            <Tile label="Avg. search position" source={gsSource} missing={gsMissing}
              value={gsOk && gs!.totals!.position != null ? String(gs!.totals!.position) : undefined}
              delta={<Delta now={gs?.totals?.position} before={gs?.previous?.position} lowerIsBetter />} />
          </div>

          <Panel title="Daily traffic">
            {gaOk && (ga!.daily?.length ?? 0) > 0 ? (
              <LineViz height={190} series={[
                { name: 'Visitors', points: ga!.daily!.map(p => ({ x: day(p.date), y: p.visitors })) },
                { name: 'Sessions', points: ga!.daily!.map(p => ({ x: day(p.date), y: p.sessions })) },
              ]} />
            ) : gsOk && (gs!.daily?.length ?? 0) > 0 ? (
              <>
                <p className="mb-2 text-[11.5px] text-[var(--orgos-text-muted)]">From Search Console until Google Analytics is readable.</p>
                <LineViz height={170} series={[
                  { name: 'Impressions', points: gs!.daily!.map(p => ({ x: day(p.date), y: p.impressions })) },
                  { name: 'Clicks', points: gs!.daily!.map(p => ({ x: day(p.date), y: p.clicks })) },
                ]} />
              </>
            ) : (
              <p className="py-10 text-center text-[12.5px] text-[var(--orgos-text-muted)]">No traffic data yet.</p>
            )}
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title={<span className="inline-flex items-center gap-2"><Globe size={14} className="text-[#5B3DF5]" aria-hidden="true" />How people find you</span>}
              action={<Tabs value={sources} onChange={setSources} options={[{ value: 'channels', label: 'Channels' }, { value: 'sites', label: 'Referring sites' }]} />}>
              <RankList unit="sessions" empty={ga?.connected ? 'No channel data yet.' : 'Connect Google Analytics to see where visitors come from.'}
                rows={(sources === 'channels' ? ga?.channels : ga?.sources)?.map(r => ({ label: r.name, value: r.value })) ?? []} />
            </Panel>

            <Panel title={<span className="inline-flex items-center gap-2"><Search size={14} className="text-[#5B3DF5]" aria-hidden="true" />Pages and searches</span>}
              action={<Tabs value={pages} onChange={setPages} options={[{ value: 'landing', label: 'Landing pages' }, { value: 'queries', label: 'Google searches' }]} />}>
              {pages === 'landing' ? (
                <RankList unit="sessions" empty={ga?.connected ? 'No landing page data yet.' : 'Connect Google Analytics to see the pages people land on.'}
                  rows={ga?.landing_pages?.map(r => ({ label: r.page, value: r.value })) ?? []} />
              ) : (
                <RankList unit="clicks" empty={gs?.connected ? 'No searches recorded yet - Search Console runs about two days behind.' : 'Connect Search Console to see the searches you appear for.'}
                  rows={gs?.queries?.map(r => ({ label: r.query, value: r.clicks, extra: `${fmt(r.impressions)} seen · #${r.position}` })) ?? []} />
              )}
            </Panel>
          </div>

        </>
      )}

      {/* Outside the website data on purpose: it needs no Google connection to work. */}
      <AiVisibilityPanel />
    </div>
  )
}

/** The Analytics tab's side rail, under Alex: what is happening now, and who it is. Same query
 *  as the main column (React Query shares it), so nothing is fetched twice. */
export function AnalyticsRail({ days }: { days: Days }) {
  const q = useSiteAnalytics(Number(days))
  const ga = q.data?.ga4
  const gs = q.data?.gsc
  if (!q.data) {
    return (
      <>
        {['Right now', 'Devices', 'Countries'].map(t => (
          <Panel key={t} title={t}><div className="space-y-2" aria-hidden="true">
            <div className="h-6 w-12 animate-pulse rounded bg-[#ece6dc]" /><div className="h-3 w-3/4 animate-pulse rounded bg-[#ece6dc]" />
          </div></Panel>
        ))}
      </>
    )
  }
  return (
    <>
        <Panel title={<span className="inline-flex items-center gap-2"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#16A34A] opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#16A34A]" /></span>Right now</span>}>
          {ga?.realtime && ga.realtime.active_now != null ? (
            <>
              <p className="font-heading text-[40px] leading-none tracking-[-0.03em] text-[var(--orgos-text)]">{ga.realtime.active_now}</p>
              <p className="mt-1 text-[12px] text-[var(--orgos-text-muted)]">on your site in the last 5 minutes</p>
              <div className="mt-4 flex h-14 items-end gap-[3px]" aria-label="Visitors per minute, last 30 minutes">
                {ga.realtime.per_minute.map((v, i) => {
                  const top = Math.max(...ga.realtime!.per_minute, 1)
                  return <span key={i} className="flex-1 rounded-t bg-[#C4B5FD]" style={{ height: `${Math.max(6, (v / top) * 100)}%`, opacity: v ? 1 : 0.35 }} />
                })}
              </div>
              <div className="mt-1 flex justify-between text-[10.5px] text-[var(--orgos-text-muted)]"><span>-30 min</span><span>now</span></div>
            </>
          ) : (
            <p className="py-8 text-center text-[12.5px] text-[var(--orgos-text-muted)]">
              {ga?.connected ? 'Live visitors appear once Google Analytics is readable.' : <ConnectLink label="Connect Google Analytics" />}
            </p>
          )}
        </Panel>
        <Panel title="Devices">
          <RankList unit="visitors" empty={ga?.connected ? 'No device data yet.' : 'Connect Google Analytics to see devices.'}
            rows={ga?.devices?.map(r => ({ label: r.name, value: r.value })) ?? []} />
        </Panel>
        <Panel title="Countries">
          {(ga?.countries?.length ?? 0) > 0 ? (
            <RankList unit="visitors" empty="" rows={ga!.countries!.map(r => ({ label: r.name, value: r.value }))} />
          ) : (
            <RankList unit="search clicks" empty={gs?.connected ? 'No country data yet.' : 'Connect a Google source to see countries.'}
              rows={gs?.countries?.map(r => ({ label: r.country.toUpperCase(), value: r.clicks, extra: `${fmt(r.impressions)} seen` })) ?? []} />
          )}
        </Panel>
    </>
  )
}
