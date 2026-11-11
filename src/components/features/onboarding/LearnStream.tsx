'use client'

/**
 * The last onboarding step: Alex learning the business, shown as it happens - and short
 * enough to take in without scrolling.
 *
 * Three small cards (what you sell, who you compete with, your playbook) fill in as the work
 * lands, under a live checklist. Nothing here asks for typing: the fact sheet's gaps, the
 * brand and the five playbook documents are all editable afterwards, so a new person is
 * shown what Alex found and is not handed a form to finish before they have seen the product.
 */

import { useEffect, useRef, useState } from 'react'
import { Check, Loader2, FileText } from 'lucide-react'

import { useAuthToken } from '@/hooks/useAuthToken'
import { onboardingApi, type OnboardingLearned } from '@/lib/api/onboarding.api'
import { marketingFoundationApi, type MarketingFoundation } from '@/lib/api/marketing-foundation.api'

/** A card that has been waiting arrives after this, signal or not - a site that cannot be
 *  read must not leave the page empty. */
const GIVE_UP_MS = 14000
/** The gap between one card arriving and the next, so they read as a sequence. */
const BEAT_MS = 1400

/** The five documents, in the order they are written. */
const DOCS = [
  ['product_information', 'Product information'],
  ['marketing_strategy', 'Marketing strategy'],
  ['competitor_analysis', 'Competitor analysis'],
  ['brand_voice', 'Brand writing guide'],
  ['content_strategy', 'Content strategy'],
] as const

function host(raw: string): string {
  try { return new URL(raw.includes('://') ? raw : `https://${raw}`).hostname.replace(/^www\./, '') } catch { return raw }
}

function Card({ title, children, wait }: { title: string; children: React.ReactNode; wait?: boolean }) {
  return (
    <section className="onboard-enter flex min-w-0 flex-col rounded-[16px] border-[1.5px] border-[#E7E2EF] bg-white p-4" aria-label={title}>
      <h3 className="mb-2.5 flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.5px] text-[#72727E]">
        {title} {wait && <Loader2 size={12} className="animate-spin text-[#5B3DF5]" aria-hidden="true" />}
      </h3>
      {children}
    </section>
  )
}

export function LearnStream({ site, marketingInstalled }: { site: string; marketingInstalled: boolean }) {
  const { getToken } = useAuthToken()
  const [learned, setLearned] = useState<OnboardingLearned | null>(null)
  const [foundation, setFoundation] = useState<MarketingFoundation | null>(null)
  const [stage, setStage] = useState(1)           // 1 what you sell, 2 rivals, 3 playbook
  const started = useRef(0)
  useEffect(() => { started.current = Date.now() }, [])

  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const read = async () => {
      try {
        const token = await getToken()
        if (!token || !alive) return
        const data = await onboardingApi.learned(token)
        if (!alive) return
        setLearned(data)
        if (data.status === 'working' || Date.now() - started.current < 20000) timer = setTimeout(read, 4000)
      } catch {
        if (alive) timer = setTimeout(read, 6000)
      }
    }
    void read()
    return () => { alive = false; if (timer) clearTimeout(timer) }
  }, [getToken])

  // The playbook is written in the background; its documents appear as they are saved.
  useEffect(() => {
    if (!marketingInstalled) return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const read = async () => {
      try {
        const token = await getToken()
        if (!token || !alive) return
        const data = await marketingFoundationApi.get(token)
        if (!alive) return
        setFoundation(data)
        const state = data.setup?.status
        if (state !== 'ready' && state !== 'failed') timer = setTimeout(read, 5000)
      } catch {
        if (alive) timer = setTimeout(read, 8000)
      }
    }
    void read()
    return () => { alive = false; if (timer) clearTimeout(timer) }
  }, [getToken, marketingInstalled])

  const readDone = !!learned && learned.status !== 'working'
  const facts = (learned?.facts ?? []).filter(f => f.stated && f.value)
  const rivals = learned?.competitors ?? []
  const brand = learned?.brand ?? {}
  const haveSell = facts.length > 0 || !!brand.positioning || !!brand.category
  const written = new Set((foundation?.documents ?? []).map(d => d.document_key))
  const writing = marketingInstalled && foundation?.setup?.status !== 'failed'

  // Each card arrives on its own signal, a beat after the one before - or on the clock.
  useEffect(() => {
    const waited = Date.now() - started.current
    if (stage === 1) {
      const t = setTimeout(() => setStage(2), haveSell || readDone ? BEAT_MS : Math.max(GIVE_UP_MS - waited, BEAT_MS))
      return () => clearTimeout(t)
    }
    if (stage === 2) {
      const t = setTimeout(() => setStage(3), BEAT_MS)
      return () => clearTimeout(t)
    }
  }, [stage, haveSell, readDone])

  const lines: { done: boolean; text: string; busy: string }[] = [
    { done: true, text: `Opened ${host(site) || 'your site'}`, busy: '' },
    { done: haveSell || readDone, text: haveSell ? 'Read what you sell and who it is for' : 'Read your site', busy: 'Reading what you sell…' },
    { done: rivals.length > 0 || readDone, text: rivals.length ? `Found ${rivals.length} ${rivals.length === 1 ? 'company' : 'companies'} you compete with` : 'Looked for who you compete with', busy: 'Looking for who you compete with…' },
    { done: stage >= 2, text: 'Picked up your brand and voice', busy: 'Picking up your brand and voice…' },
    { done: stage >= 3 && (!writing || foundation?.setup?.status === 'ready'), text: 'Drafted the playbook your team works from', busy: 'Drafting your playbook…' },
  ]
  const current = lines.findIndex(l => !l.done)
  const open = (learned?.open_questions?.length ?? learned?.questions.length ?? 0)

  return (
    <div className="max-w-[1100px]">
      <div className="mb-5 rounded-[16px] border-[1.5px] border-[#E7E2EF] bg-white px-5 py-4" aria-live="polite">
        <p className="text-[13px] font-bold text-[#1D1A2B]">
          {current === -1 ? 'Alex has read your business.' : 'Alex is learning your business…'}
        </p>
        <ul className="mt-3 space-y-2">
          {lines.map((l, i) => (
            <li key={l.text} className={`flex items-center gap-2.5 text-[13px] transition-colors ${i > current && current !== -1 ? 'text-[#B3AEC0]' : 'text-[#3F3F46]'}`}>
              {l.done ? (
                <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#22C55E]">
                  <Check size={11} className="text-white" strokeWidth={3} aria-hidden="true" />
                </span>
              ) : i === current ? (
                <Loader2 size={15} className="shrink-0 animate-spin text-[#5B3DF5]" aria-hidden="true" />
              ) : (
                <span className="h-[18px] w-[18px] shrink-0 rounded-full border-[1.5px] border-[#DDD8EA]" aria-hidden="true" />
              )}
              <span>{l.done || i !== current ? l.text : l.busy}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Card title="What you sell" wait={!haveSell && !readDone}>
          {haveSell ? (
            <div className="space-y-1.5 text-[13px] leading-snug text-[#3F3F46]">
              {brand.category && <p className="font-bold text-[#1D1A2B]">{brand.category}</p>}
              {brand.positioning && <p className="line-clamp-3">{brand.positioning}</p>}
              {brand.audience && brand.audience.length > 0 && (
                <p className="text-[12px] text-[#72727E]">For {brand.audience.slice(0, 2).join(' · ')}</p>
              )}
              {!brand.positioning && facts[0] && <p className="line-clamp-3"><span className="font-semibold">{facts[0].label}: </span>{facts[0].value}</p>}
            </div>
          ) : (
            <p className="text-[12.5px] text-[#72727E]">{readDone ? 'Your site did not say much - you can fill the gaps later.' : 'Reading your site…'}</p>
          )}
        </Card>

        {stage >= 2 ? (
          <Card title="Who you compete with" wait={!rivals.length && !readDone}>
            {rivals.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5">
                {rivals.slice(0, 5).map(r => (
                  <li key={r.domain || r.name} className="rounded-full border border-[#E7E2EF] bg-[#FAF8FF] px-2.5 py-1 text-[12px] font-medium text-[#3F3F46]">{r.name}</li>
                ))}
              </ul>
            ) : (
              <p className="text-[12.5px] text-[#72727E]">{readDone ? 'No rivals found yet - you can add some later.' : 'Searching…'}</p>
            )}
          </Card>
        ) : <div className="hidden md:block" />}

        {stage >= 3 ? (
          <Card title="Your playbook" wait={writing && foundation?.setup?.status !== 'ready'}>
            {marketingInstalled ? (
              <ul className="space-y-1.5">
                {DOCS.map(([key, label]) => (
                  <li key={key} className="flex items-center gap-2 text-[12.5px] text-[#3F3F46]">
                    {written.has(key)
                      ? <Check size={13} className="shrink-0 text-[#22C55E]" strokeWidth={3} aria-hidden="true" />
                      : <FileText size={13} className="shrink-0 text-[#B3AEC0]" aria-hidden="true" />}
                    <span className={written.has(key) ? 'font-medium' : 'text-[#9A95A8]'}>{label}</span>
                    {!written.has(key) && writing && <span className="text-[11px] text-[#9A95A8]">writing…</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12.5px] text-[#72727E]">Add Marketing from Departments and Alex writes these for you.</p>
            )}
          </Card>
        ) : <div className="hidden md:block" />}
      </div>

      {readDone && (
        <p className="onboard-enter mt-4 text-[13px] text-[#5F5A6E]">
          {open > 0
            ? `Alex has ${open} ${open === 1 ? 'question' : 'questions'} about gaps your site left. You can answer them any time from Alex.`
            : 'Everything is editable later from Departments and Documents.'}
        </p>
      )}
    </div>
  )
}
