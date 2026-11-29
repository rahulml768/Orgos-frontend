'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, CircleDashed, ExternalLink, Pencil, Plus, RefreshCw, Users } from 'lucide-react'
import { useAuthToken } from '@/hooks/useAuthToken'
import { useConnected, useSetConnected } from '@/hooks/useHome'
import { useIntegrationConnect } from '@/hooks/useIntegrationConnect'
import { companyApi, type CompetitorSearch } from '@/lib/api/company.api'
import { ROUTES } from '@/lib/constants'
import { siteDomain } from '@/lib/onboarding/presence'
import { Favicon } from '@/components/ui/Favicon'
import { LinkedInMark, XMark } from '@/components/brand/logos'
import type { CompanyProfile } from '@/lib/api/company.api'
import type { MarketingFoundation } from '@/lib/api/marketing-foundation.api'
import type { WeekData } from '@/lib/api/dashboard.api'
import { Panel, PanelLink, SkeletonRows } from './parts'

const chip = 'inline-flex items-center gap-1.5 rounded-lg bg-[#f7f4ee] px-2 py-1 text-[12px] text-[var(--orgos-text-secondary)]'
const addChip = 'inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[var(--orgos-border)] px-2 py-1 text-[12px] font-medium text-[var(--orgos-text-muted)] hover:border-[#cfc3f7] hover:text-[#5B3DF5]'

// The company as the team knows it: site, size, and where it posts.
export function CompanyCard({ profile }: { profile: CompanyProfile | undefined }) {
  if (!profile) return <Panel title="What Alex knows"><SkeletonRows rows={2} /></Panel>
  const domain = siteDomain(profile.website ?? '')
  return (
    <Panel title="What Alex knows" action={<Link href={ROUTES.SETTINGS} aria-label="Edit company" className="grid h-7 w-7 place-items-center rounded-lg text-[var(--orgos-text-muted)] hover:bg-[#f5f2ec] hover:text-[var(--orgos-text)]"><Pencil size={13} /></Link>}>
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#efeaf8] bg-white"><Favicon key={domain} domain={domain} size={24} /></span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold text-[var(--orgos-text)]">{profile.name}</p>
          {domain && <a href={profile.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12.5px] text-[var(--orgos-text-muted)] hover:text-[#5B3DF5]">{domain}<ExternalLink size={11} aria-hidden="true" /></a>}
        </div>
      </div>
      {profile.description && <p className="mt-3 line-clamp-3 text-[12.5px] leading-relaxed text-[var(--orgos-text-secondary)]">{profile.description}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {profile.company_size && <span className={chip}><Users size={12} aria-hidden="true" />{profile.company_size} people</span>}
        {profile.industry && <span className={chip}>{profile.industry}</span>}
        <ConnectChip ids={['linkedin']} label="LinkedIn" icon={<LinkedInMark size={12} />}
          href={profile.linkedin_url || undefined} />
        <ConnectChip ids={['twitter', 'x']} label={profile.x_handle ? `@${profile.x_handle}` : 'X'} icon={<XMark size={11} />}
          href={profile.x_handle ? `https://x.com/${profile.x_handle}` : undefined} />
      </div>
    </Panel>
  )
}

// A place the company posts: connected, it opens the account; not yet, "+" connects it right here.
// These sent the founder to Settings, which is not where an account is connected.
function ConnectChip({ ids, label, icon, href }: { ids: string[]; label: string; icon: React.ReactNode; href?: string }) {
  const connected = useConnected()
  const setConnected = useSetConnected()
  const { connect, connecting, errors } = useIntegrationConnect(new Set(connected.data ?? []), setConnected)
  const on = ids.some(id => connected.data?.includes(id))
  if (on) {
    return href
      ? <a href={href} target="_blank" rel="noopener noreferrer" className={chip}>{icon}{label}<Check size={11} className="text-[#15803D]" aria-hidden="true" /></a>
      : <Link href={ROUTES.INTEGRATIONS} className={chip}>{icon}{label}<Check size={11} className="text-[#15803D]" aria-hidden="true" /></Link>
  }
  const busy = connecting === ids[0]
  const error = errors[ids[0]]
  return (
    <button type="button" onClick={() => void connect(ids[0])} disabled={!!connecting || !connected.data}
      title={error || `Connect ${label}`} aria-label={`Connect ${label}`}
      className={`${addChip} disabled:opacity-60 ${error ? 'border-red-300 text-red-600' : ''}`}>
      {busy ? <RefreshCw size={12} className="animate-spin" aria-hidden="true" /> : <Plus size={12} aria-hidden="true" />}{label}
    </button>
  )
}

// The five playbook documents and whether each has been checked.
const PLAYBOOK_DOCS: [string, string][] = [
  ['product_information', 'Product information'],
  ['marketing_strategy', 'Marketing strategy'],
  ['competitor_analysis', 'Competitor analysis'],
  ['brand_voice', 'Brand voice'],
  ['content_strategy', 'Content plan'],
]

// The five documents every writer works from: each one as it is saved, and a plain line when all are.
export function PlaybookCard({ playbook }: { playbook: MarketingFoundation | null | undefined }) {
  if (!playbook) return null
  const saved = new Map(playbook.documents.map(d => [d.document_key, d]))
  const status = playbook.setup?.status
  const writing = !!status && status !== 'ready' && status !== 'failed'
  const ready = status === 'ready' || saved.size >= PLAYBOOK_DOCS.length
  if (!saved.size && !writing && status !== 'failed') return null
  const nextKey = ready ? null : PLAYBOOK_DOCS.find(([key]) => !saved.has(key))?.[0]
  return (
    <Panel title="Playbook" action={<PanelLink href={ROUTES.PLAYBOOK}>Open</PanelLink>}>
      <p className={`mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold ${ready ? 'text-[#15803D]' : 'text-[var(--orgos-text-secondary)]'}`} data-testid="playbook-state">
        {ready
          ? <><Check size={14} aria-hidden="true" />Your playbook is ready</>
          : status === 'failed'
            ? <>Paused - the team will pick it up again</>
            : <><CircleDashed size={14} className="animate-spin text-[#5B3DF5]" aria-hidden="true" />Writing your five documents ({saved.size} of {PLAYBOOK_DOCS.length})</>}
      </p>
      <ul className="space-y-1">
        {PLAYBOOK_DOCS.map(([key, label]) => {
          const doc = saved.get(key)
          const now = key === nextKey && status !== 'failed'
          return (
            <li key={key}>
              <Link href={`${ROUTES.PLAYBOOK}?doc=${key}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[13px] text-[var(--orgos-text)] hover:bg-[#f7f4ee]">
                <span className="truncate">{doc?.title || label}</span>
                {!doc
                  ? <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[var(--orgos-text-muted)]">
                      {now && <CircleDashed size={11} className="animate-spin text-[#5B3DF5]" aria-hidden="true" />}
                      {now ? 'Writing' : 'Waiting'}
                    </span>
                  : doc.status === 'reviewed'
                    ? <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#15803D]"><Check size={12} aria-hidden="true" />Checked</span>
                    : <span className="shrink-0 rounded-md bg-[#f1edff] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#5B3DF5]">To check</span>}
              </Link>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

// Who the company competes with, each by its own site's icon.
// `competitors` is undefined until the profile has loaded: "None on file yet" said in that gap
// was a false claim about a company with eight on file.
export function CompetitorsCard({ competitors, onFound }: { competitors: string[] | undefined; onFound?: () => void }) {
  const search = useCompetitorSearch(onFound)
  const iconBtn = 'grid h-7 w-7 place-items-center rounded-lg text-[var(--orgos-text-muted)] hover:bg-[#f5f2ec] hover:text-[var(--orgos-text)] disabled:opacity-60'
  if (!competitors) return <Panel title="Competitors"><SkeletonRows rows={2} /></Panel>
  return (
    <Panel title="Competitors" count={competitors.length || undefined} action={
      <span className="flex items-center gap-0.5">
        <button type="button" onClick={search.start} disabled={search.running} aria-label="Search for competitors again"
          title="Search for competitors again" className={iconBtn}>
          <RefreshCw size={13} className={search.running ? 'animate-spin text-[#5B3DF5]' : ''} />
        </button>
        <Link href={ROUTES.SETTINGS} aria-label="Edit competitors" className={iconBtn}><Pencil size={13} /></Link>
      </span>
    }>
      {search.message && (
        <p role="status" className={`mb-2 text-[12px] leading-relaxed ${search.running ? 'text-[#5B3DF5]' : 'text-[var(--orgos-text-muted)]'}`}>{search.message}</p>
      )}
      {competitors.length === 0 ? (
        <p className="text-[12.5px] leading-relaxed text-[var(--orgos-text-muted)]">None on file yet. The team looks for them while it writes your playbook, or tell Alex who you lose deals to.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-1.5">
          {competitors.map(c => {
            const domain = siteDomain(c)
            const body = <><Favicon key={domain} domain={domain} size={15} /><span className="truncate">{c}</span></>
            return (
              <li key={c}>
                {domain
                  ? <a href={`https://${domain}`} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] text-[var(--orgos-text)] hover:bg-[#f7f4ee]">{body}</a>
                  : <span className="flex items-center gap-2 px-2 py-1.5 text-[12.5px] text-[var(--orgos-text)]">{body}</span>}
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

/** Runs a fresh competitor search and reports it. The search takes a minute or two, so it is
 *  started, then checked every few seconds until it finishes. */
function useCompetitorSearch(onFound?: () => void) {
  const { getToken } = useAuthToken()
  const [state, setState] = useState<CompetitorSearch>({ status: 'idle' })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  const follow = useCallback(async () => {
    const token = await getToken()
    if (!token) return
    try {
      const now = await companyApi.competitorSearchStatus(token)
      setState(now)
      if (now.status === 'running') { timer.current = setTimeout(() => void follow(), 4000); return }
      if (now.status === 'done' && (now.added?.length ?? 0) > 0) onFound?.()
    } catch {
      setState({ status: 'failed', note: 'Could not check the search. Try again in a moment.' })
    }
  }, [getToken, onFound])

  const start = useCallback(async () => {
    const token = await getToken()
    if (!token) return
    setState({ status: 'running' })
    try {
      const began = await companyApi.searchCompetitors(token)
      setState(began)
      timer.current = setTimeout(() => void follow(), 4000)
    } catch {
      setState({ status: 'failed', note: 'The search could not start. Try again in a moment.' })
    }
  }, [getToken, follow])

  const added = state.added?.length ?? 0
  const message = state.status === 'running'
    ? 'Searching the web for companies that sell what you sell…'
    : state.status === 'done'
      ? added ? `Added ${added} new: ${state.added!.join(', ')}.` : (state.note || 'No new competitors turned up.')
      : state.status === 'failed' ? (state.note || 'The search did not finish.') : ''
  return { start: () => void start(), running: state.status === 'running', message }
}

// What got finished this week, and by whom.
// `done` is undefined until the week has loaded - "Nothing finished yet" is only true once it has.
export function DoneCard({ done }: { done: WeekData['done'] | undefined }) {
  return (
    <Panel title="Done this week" action={<PanelLink href={`${ROUTES.WORK}?tab=all`} />}>
      {!done ? <SkeletonRows rows={2} /> : done.length === 0 ? <p className="text-[12.5px] text-[var(--orgos-text-muted)]">Nothing finished yet this week.</p> : (
        <ul className="space-y-2">
          {done.slice(0, 5).map((d, i) => (
            <li key={`${d.title}-${i}`} className="flex items-start gap-2 text-[12.5px]">
              <Check size={14} strokeWidth={2.6} className="mt-[2px] shrink-0 text-[#22C55E]" aria-hidden="true" />
              <span className="min-w-0">
                <span className="text-[var(--orgos-text)]">{d.title}</span>
                <span className="text-[var(--orgos-text-muted)]"> · {d.kind === 'approved' ? 'approved by you' : d.who || d.team}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
