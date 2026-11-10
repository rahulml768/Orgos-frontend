'use client'

/**
 * The last onboarding step: Alex learning the business, shown as it happens.
 *
 * What used to be three review screens (facts, brand, playbook) is one page that fills in
 * as the work lands - a live checklist at the top ticks off real signals from the read of the
 * site (it has been read, a fact was found, rivals turned up), and each section slides in
 * once the one before it has something to show. The sections are the same components as
 * before, so nothing about what can be corrected here has changed - only that it no longer
 * arrives as three clicks, or all at once.
 */

import { useEffect, useRef, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'

import { useAuthToken } from '@/hooks/useAuthToken'
import { onboardingApi, type OnboardingLearned } from '@/lib/api/onboarding.api'
import { FactsReview } from './FactsReview'
import { BrandReview } from './BrandReview'
import { StrategyReview } from './StrategyReview'

/** A section that has been waiting arrives after this, signal or not - a site that cannot be
 *  read must not hold the page shut. */
const GIVE_UP_MS = 14000
/** The gap between one section arriving and the next, so they read as a sequence. */
const BEAT_MS = 1600

function host(raw: string): string {
  try { return new URL(raw.includes('://') ? raw : `https://${raw}`).hostname.replace(/^www\./, '') } catch { return raw }
}

export function LearnStream({ site, marketingInstalled }: { site: string; marketingInstalled: boolean }) {
  const { getToken } = useAuthToken()
  const [learned, setLearned] = useState<OnboardingLearned | null>(null)
  const [stage, setStage] = useState(1)           // 1 facts, 2 brand, 3 playbook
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

  const status = learned?.status
  const readDone = !!learned && status !== 'working'
  const haveFacts = (learned?.facts.length ?? 0) > 0
  const haveRivals = (learned?.competitors.length ?? 0) > 0

  // Each section arrives on its own signal, a beat after the one before it - or on the
  // clock, so a site we could not read does not leave the page half empty.
  useEffect(() => {
    const waited = Date.now() - started.current
    if (stage === 1 && (haveFacts || readDone)) {
      const t = setTimeout(() => setStage(2), BEAT_MS)
      return () => clearTimeout(t)
    }
    if (stage === 1 && waited < GIVE_UP_MS) {
      const t = setTimeout(() => setStage(2), GIVE_UP_MS - waited)
      return () => clearTimeout(t)
    }
    if (stage === 2) {
      const t = setTimeout(() => setStage(3), BEAT_MS * 1.5)
      return () => clearTimeout(t)
    }
  }, [stage, haveFacts, readDone])

  const lines: { done: boolean; text: string; busy: string }[] = [
    { done: true, text: `Opened ${host(site) || 'your site'}`, busy: '' },
    { done: haveFacts || (readDone && !haveFacts), text: haveFacts ? 'Read what you sell and who it is for' : 'Read your site', busy: 'Reading what you sell…' },
    { done: haveRivals || readDone, text: haveRivals ? `Found ${learned!.competitors.length} ${learned!.competitors.length === 1 ? 'company' : 'companies'} you compete with` : 'Looked for who you compete with', busy: 'Looking for who you compete with…' },
    { done: stage >= 2, text: 'Picked up your brand and voice', busy: 'Picking up your brand and voice…' },
    { done: stage >= 3, text: 'Drafted the playbook your team works from', busy: 'Drafting your playbook…' },
  ]
  const current = lines.findIndex(l => !l.done)

  return (
    <div className="max-w-[1100px]">
      <div className="mb-6 rounded-[16px] border-[1.5px] border-[#E7E2EF] bg-white px-5 py-4" aria-live="polite">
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

      <div className="onboard-enter"><FactsReview /></div>
      {stage >= 2 && <div className="onboard-enter mt-10 border-t border-[#E7E2EF] pt-8"><BrandReview /></div>}
      {stage >= 3 && <div className="onboard-enter mt-10 border-t border-[#E7E2EF] pt-8"><StrategyReview marketingInstalled={marketingInstalled} /></div>}
    </div>
  )
}
