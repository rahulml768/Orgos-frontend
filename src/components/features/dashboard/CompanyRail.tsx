'use client'

import Link from 'next/link'
import { Check, CircleDashed, ExternalLink, Pencil, Plus, Users } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { siteDomain } from '@/lib/onboarding/presence'
import { Favicon } from '@/components/ui/Favicon'
import { LinkedInMark, XMark } from '@/components/brand/logos'
import type { CompanyProfile } from '@/lib/api/company.api'
import type { MarketingFoundation } from '@/lib/api/marketing-foundation.api'
import type { WeekData } from '@/lib/api/dashboard.api'
import { Panel, PanelLink } from './parts'

const chip = 'inline-flex items-center gap-1.5 rounded-lg bg-[#f7f4ee] px-2 py-1 text-[12px] text-[var(--orgos-text-secondary)]'
const addChip = 'inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[var(--orgos-border)] px-2 py-1 text-[12px] font-medium text-[var(--orgos-text-muted)] hover:border-[#cfc3f7] hover:text-[#5B3DF5]'

// The company as the team knows it: site, size, and where it posts.
export function CompanyCard({ profile }: { profile: CompanyProfile | undefined }) {
  if (!profile) return <div className="h-[150px] animate-pulse rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)]" />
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
        {profile.linkedin_url
          ? <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className={chip}><LinkedInMark size={12} />LinkedIn</a>
          : <Link href={ROUTES.SETTINGS} className={addChip}><Plus size={12} aria-hidden="true" />LinkedIn</Link>}
        {profile.x_handle
          ? <a href={`https://x.com/${profile.x_handle}`} target="_blank" rel="noopener noreferrer" className={chip}><XMark size={11} />@{profile.x_handle}</a>
          : <Link href={ROUTES.SETTINGS} className={addChip}><Plus size={12} aria-hidden="true" />X</Link>}
      </div>
    </Panel>
  )
}

// The five playbook documents and whether each has been checked.
export function PlaybookCard({ playbook }: { playbook: MarketingFoundation | null | undefined }) {
  if (!playbook) return null
  const writing = playbook.setup && playbook.setup.status !== 'ready' && playbook.setup.status !== 'failed'
  if (!playbook.documents.length && !writing) return null
  return (
    <Panel title="Playbook" action={<PanelLink href={ROUTES.DOCUMENTS}>Open</PanelLink>}>
      {playbook.documents.length === 0 ? (
        <p className="flex items-center gap-2 text-[12.5px] text-[var(--orgos-text-secondary)]"><CircleDashed size={14} className="animate-spin text-[#5B3DF5]" aria-hidden="true" />The team is writing your five documents.</p>
      ) : (
        <ul className="space-y-1">
          {playbook.documents.map(d => (
            <li key={d.document_key}>
              <Link href={ROUTES.DOCUMENTS} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[13px] text-[var(--orgos-text)] hover:bg-[#f7f4ee]">
                <span className="truncate">{d.title}</span>
                {d.status === 'reviewed'
                  ? <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#15803D]"><Check size={12} aria-hidden="true" />Checked</span>
                  : <span className="shrink-0 rounded-md bg-[#f1edff] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#5B3DF5]">To check</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

// Who the company competes with, each by its own site's icon.
export function CompetitorsCard({ competitors }: { competitors: string[] }) {
  return (
    <Panel title="Competitors" count={competitors.length || undefined} action={<Link href={ROUTES.SETTINGS} aria-label="Edit competitors" className="grid h-7 w-7 place-items-center rounded-lg text-[var(--orgos-text-muted)] hover:bg-[#f5f2ec] hover:text-[var(--orgos-text)]"><Pencil size={13} /></Link>}>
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

// What got finished this week, and by whom.
export function DoneCard({ done }: { done: WeekData['done'] }) {
  return (
    <Panel title="Done this week" action={<PanelLink href={`${ROUTES.WORK}?tab=all`} />}>
      {done.length === 0 ? <p className="text-[12.5px] text-[var(--orgos-text-muted)]">Nothing finished yet this week.</p> : (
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
