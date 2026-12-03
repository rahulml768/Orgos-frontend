'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDownRight, ArrowUpRight, ChevronDown, Loader2, Sparkles } from 'lucide-react'
import { LineViz } from '@/components/features/chat/visualizations/Charts'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useAuthStore } from '@/stores/auth.store'
import { aiVisibilityApi, type VisibilityStatus } from '@/lib/api/aiVisibility.api'
import { apiErrorMessage } from '@/lib/api/onboarding.api'
import { Panel } from './parts'

const SLOW_MS = 15 * 60_000             // a scan takes about two minutes; one older than this was cut off
const minutesAgo = (iso?: string) => (iso ? (Date.now() - new Date(iso).getTime()) / 60_000 : 0)

// Worth checking again soon: a scan is running, or tracking just started and the first result is due.
function waiting(d?: VisibilityStatus): boolean {
  if (!d?.tracking?.enabled) return false
  if (d.scan?.status === 'running') return minutesAgo(d.scan.started_at) * 60_000 < SLOW_MS
  return !d.latest && !d.scan && minutesAgo(d.tracking.since ?? undefined) < 30
}

const week = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })

// Points up or down with the change; a baseline has no change to show.
function Change({ value, unit = ' pts' }: { value?: number | null; unit?: string }) {
  if (value == null || value === 0) return value === 0 ? <span className="text-[12px] text-[var(--orgos-text-muted)]">no change</span> : null
  const up = value > 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`inline-flex items-center gap-0.5 text-[12px] font-semibold ${up ? 'text-green-700' : 'text-red-600'}`}>
      <Icon size={13} aria-hidden="true" />{up ? '+' : ''}{value}{unit}
    </span>
  )
}

// Who wins these answers: the brands the engines actually name, with you among them.
function WhoIsNamed({ latest }: { latest: NonNullable<VisibilityStatus['latest']> }) {
  const company = useAuthStore(st => st.activeWorkspace?.name) ?? ''
  const named = latest.insights?.named_brands?.length ? latest.insights.named_brands : (latest.insights?.competitors ?? [])
  if (named.length === 0) return null
  const you = latest.brand_rates?.[company] ?? 0
  const rows = [...named.slice(0, 5).map(r => ({ ...r, you: false })), { name: company ? `You (${company})` : 'You', rate: you, you: true }]
  return (
    <div className="mt-4">
      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--orgos-text-muted)]">Who the engines name</p>
      <ul className="space-y-1">
        {rows.map(r => (
          <li key={r.name} className={`flex items-center justify-between gap-2 text-[12.5px] ${r.you ? 'font-semibold text-[#5B3DF5]' : 'text-[var(--orgos-text)]'}`}>
            <span className="truncate">{r.name}</span><span>{r.rate}% of answers</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// How often AI answer engines name the company for the same buyer questions, week after week.
export function AiVisibilityPanel() {
  const { getToken, isSignedIn } = useAuthToken()
  const ws = useAuthStore(s => s.activeWorkspace?.id ?? 'ws')
  const client = useQueryClient()
  const key = ['home', ws, 'ai-visibility']
  const q = useQuery({
    queryKey: key,
    enabled: !!isSignedIn,
    queryFn: async () => aiVisibilityApi.status((await getToken()) ?? ''),
    // Always fresh when the card opens or the tab comes back - the app's 5-minute default is too long here.
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    // While a scan runs, check every 10s - in a background tab too, so the result is there on return.
    refetchInterval: query => (waiting(query.state.data) ? 10_000 : false),
    refetchIntervalInBackground: true,
    retry: 1,
  })
  const save = (data: VisibilityStatus) => client.setQueryData(key, data)
  const start = useMutation({ mutationFn: async () => aiVisibilityApi.start((await getToken()) ?? ''), onSuccess: save })
  const toggle = useMutation({
    mutationFn: async (enabled: boolean) => aiVisibilityApi.update((await getToken()) ?? '', { enabled }),
    onSuccess: save,
  })
  const [showQuestions, setShowQuestions] = useState(false)

  const d = q.data
  const title = <span className="inline-flex items-center gap-2"><Sparkles size={14} className="text-[#5B3DF5]" aria-hidden="true" />AI visibility</span>
  if (!d) {
    return <Panel title={title}><p className="py-6 text-center text-[12.5px] text-[var(--orgos-text-muted)]">{q.isError ? 'Could not load AI visibility.' : 'Loading…'}</p></Panel>
  }
  const engines = d.engines
  const engineNote = engines.not_connected.length > 0 && (
    <p className="mt-3 text-[11.5px] text-[var(--orgos-text-muted)]">
      Asks {engines.connected.join(', ') || 'no engine yet'} · Not connected: {engines.not_connected.join(', ')}
    </p>
  )

  if (!d.tracking) {
    return (
      <Panel title={title}>
        <p className="text-[13px] text-[var(--orgos-text)]">How often AI answer engines name you when a buyer asks them for a tool like yours.</p>
        <p className="mt-1 text-[12.5px] text-[var(--orgos-text-muted)]">
          The same 10 buyer questions every week, so you see the trend - and the questions where they name a competitor instead go to your marketing team&apos;s weekly plan.
        </p>
        {start.isError && <p className="mt-2 text-[12px] text-red-600">{apiErrorMessage(start.error, 'Could not start tracking.')}</p>}
        <button type="button" disabled={start.isPending || engines.connected.length === 0} onClick={() => start.mutate()}
          className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a1714] px-3.5 text-[13px] font-medium text-white hover:bg-black disabled:opacity-50">
          {start.isPending && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}Start weekly tracking
        </button>
        {engineNote}
      </Panel>
    )
  }

  const latest = d.latest
  const change = d.change
  const slow = d.scan?.status === 'running' && minutesAgo(d.scan.started_at) * 60_000 >= SLOW_MS
  const running = d.scan?.status === 'running' && !slow
  const trend = d.history.filter(h => h.score != null)
  const pause = (
    <button type="button" disabled={toggle.isPending} onClick={() => toggle.mutate(!d.tracking!.enabled)}
      className="text-[12px] font-medium text-[var(--orgos-text-muted)] underline-offset-2 hover:underline disabled:opacity-50">
      {d.tracking.enabled ? 'Pause' : 'Resume'}
    </button>
  )

  return (
    <Panel title={title} action={pause}>
      {running && (
        <p className="mb-3 flex items-center gap-2 rounded-lg bg-[#f1edff] px-3 py-2 text-[12.5px] text-[#4527D6]">
          <Loader2 size={13} className="animate-spin" aria-hidden="true" />Asking the engines this week&apos;s questions - about two minutes. You can leave this page; the report also comes by email.
        </p>
      )}
      {slow && (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900">This week&apos;s scan was cut off (the server restarted). It is picked up again automatically within 20 minutes.</p>
      )}
      {d.scan?.status === 'failed' && (
        <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-[12.5px] text-red-700">This week&apos;s scan failed ({d.scan.error}). It is tried again automatically.</p>
      )}
      {!d.tracking.enabled && <p className="mb-3 text-[12.5px] text-amber-800">Paused - no scans run until you resume.</p>}

      {!latest ? (
        !running && <p className="py-4 text-[12.5px] text-[var(--orgos-text-muted)]">The first scan runs on the next pass.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
            <span className="text-[30px] font-bold leading-none tracking-[-0.02em] text-[var(--orgos-text)]">{latest.score ?? 0}%</span>
            {change?.comparable ? <Change value={change.score_change} /> : (
              <span className="text-[12px] text-[var(--orgos-text-muted)]">{change?.reason === 'the questions changed' ? 'new baseline - the questions changed' : 'baseline - the trend starts next week'}</span>
            )}
          </div>
          <p className="mt-1 text-[12px] text-[var(--orgos-text-muted)]">of AI answers name you or cite your site · week of {week(latest.week_start)}</p>

          {trend.length >= 2 && (
            <div className="mt-3">
              <LineViz height={150} unit="%" series={[{ name: 'Visibility', points: trend.map(h => ({ x: week(h.week_start), y: h.score as number })) }]} />
            </div>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--orgos-text-muted)]">By engine</p>
              <ul className="space-y-1">
                {Object.entries(latest.engines).map(([name, s]) => (
                  <li key={name} className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="text-[var(--orgos-text)]">{name}{s.web_search === false && <span className="text-[var(--orgos-text-muted)]"> · from memory</span>}</span>
                    <span className="flex items-center gap-2">
                      <Change value={change?.comparable ? change.engines?.[name] : undefined} />
                      {s.answered ? (
                        <span className="w-10 text-right font-semibold text-[var(--orgos-text)]">{s.visible_rate == null ? '-' : `${s.visible_rate}%`}</span>
                      ) : <span className="text-right text-[12px] text-red-600">failed</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--orgos-text-muted)]">Share of voice</p>
              <ul className="space-y-1">
                {Object.entries(latest.share_of_voice).filter(([, v]) => v > 0).length === 0 && (
                  <li className="text-[12px] text-[var(--orgos-text-muted)]">No tracked brand was named.</li>
                )}
                {Object.entries(latest.share_of_voice).filter(([, v]) => v > 0).slice(0, 5).map(([brand, v]) => (
                  <li key={brand} className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="truncate text-[var(--orgos-text)]">{brand}</span>
                    <span className="font-semibold text-[var(--orgos-text)]">{v}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {change?.comparable && ((change.won?.length ?? 0) > 0 || (change.lost?.length ?? 0) > 0) && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {[['Won this week', change.won, 'text-green-700'] as const, ['Lost this week', change.lost, 'text-red-600'] as const].map(([label, items, cls]) => (
                <div key={label}>
                  <p className={`mb-1 text-[11px] font-medium uppercase tracking-[0.04em] ${cls}`}>{label}</p>
                  {(items ?? []).length === 0 ? <p className="text-[12px] text-[var(--orgos-text-muted)]">None</p> : (
                    <ul className="space-y-1 text-[12.5px] text-[var(--orgos-text)]">
                      {(items ?? []).slice(0, 5).map(i => <li key={i.engine + i.question}><span className="font-medium">{i.engine}:</span> {i.question}</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}

          <WhoIsNamed latest={latest} />

          {(latest.fixes?.length ?? 0) > 0 && (
            <div className="mt-4 rounded-xl bg-[#f5f2ec] px-3.5 py-3">
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--orgos-text-secondary)]">How to get named</p>
              <ol className="list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-[var(--orgos-text)]">
                {latest.fixes!.map(step => <li key={step}>{step}</li>)}
              </ol>
            </div>
          )}

          {latest.gaps.length > 0 && (
            <div className="mt-4">
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--orgos-text-muted)]">Competitors named instead of you</p>
              <ul className="space-y-1.5">
                {latest.gaps.slice(0, 5).map(g => (
                  <li key={g.question} className="text-[12.5px] text-[var(--orgos-text)]">
                    {g.question}<span className="text-[var(--orgos-text-muted)]"> - {g.competitors_named.join(', ')}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-[11.5px] text-[var(--orgos-text-muted)]">These go to your marketing team&apos;s weekly plan.</p>
            </div>
          )}
        </>
      )}

      <button type="button" onClick={() => setShowQuestions(v => !v)} aria-expanded={showQuestions}
        className="mt-4 inline-flex items-center gap-1 text-[12px] font-medium text-[#5B3DF5]">
        The {d.tracking.questions.length} questions asked every week <ChevronDown size={13} className={`transition ${showQuestions ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {showQuestions && (
        <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-[12.5px] text-[var(--orgos-text)]">
          {d.tracking.questions.map(question => <li key={question}>{question}</li>)}
        </ol>
      )}
      {engineNote}
    </Panel>
  )
}
