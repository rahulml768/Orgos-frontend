'use client'

/**
 * What signup read off the company's own site, shown where a founder goes to look.
 *
 * This lived on the chat welcome screen, which meant it reappeared on top of EVERY new
 * chat - the same wall of category, facts, gaps and competitors, in front of somebody
 * who opened a blank chat to type one sentence. Read once it is orientation; read on
 * every new chat it is furniture in the doorway.
 *
 * It belongs on "What Alex knows", next to everything else the product will tell you it
 * knows about you, where a founder arrives already asking the question it answers.
 */

import { useEffect, useState } from 'react'

import { onboardingApi, type OnboardingLearned } from '@/lib/api/onboarding.api'
import { useAuthToken } from '@/hooks/useAuthToken'
import { DocumentUpload, GapForm, QuestionRow } from '@/components/features/onboarding/FactsReview'

const ORIGIN_LABEL: Record<string, string> = {
  founder: 'You told us',
  document: 'From a document',
  profile: 'From signup',
}

export function OnboardingLearnedCard() {
  const { getToken } = useAuthToken()
  const [learned, setLearned] = useState<OnboardingLearned | null>(null)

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
        // Poll only while it is genuinely mid-crawl. Once the answer is 'ready' - or
        // there was never a site to read - there is nothing further to wait for.
        if (data.status === 'working') timer = setTimeout(read, 8000)
      } catch {
        /* nothing to show is the right fallback; never block the page on this */
      }
    }
    void read()
    return () => { alive = false; if (timer) clearTimeout(timer) }
  }, [getToken])

  const brand = learned?.brand ?? {}
  const stated = (learned?.facts ?? []).filter(f => f.stated)
  const gaps = learned?.gaps ?? []
  const questions = learned?.open_questions ?? []
  const hasSomething =
    learned?.status === 'ready' && (stated.length > 0 || !!brand.category)

  if (learned?.status === 'working') {
    return (
      <section className="mb-8 rounded-xl border border-[#E8E8EC] bg-white p-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#7c3aed]" />
          <p className="text-[13.5px] font-semibold text-[#0D0D0D]">
            Reading {learned.site.replace(/^https?:\/\//, '')}
          </p>
        </div>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#72727E]">
          Pulling out what you sell, who it is for and what you charge, so the team writes
          from your own words.
        </p>
      </section>
    )
  }

  // Nothing read - no site, or one we could not read - is exactly when a document is the
  // way in, so the upload still shows. Before the first answer arrives, nothing does.
  if (!learned) return null
  if (!hasSomething) {
    return (
      <section className="mb-10" data-testid="learned-empty">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7c3aed]">
          What we know about you
        </p>
        <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-[#72727E]">
          We have nothing from your website yet. Upload a pitch deck, pricing sheet or
          one-pager and the whole team works from it.
        </p>
        <div className="mt-4 max-w-xl">
          <DocumentUpload documents={learned.documents ?? []} onChanged={setLearned} />
        </div>
      </section>
    )
  }

  return (
    <section className="mb-10">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7c3aed]">
        What we read about you
      </p>
      <h2 className="mt-2 font-heading text-[26px] font-normal tracking-[-0.03em] text-[var(--orgos-text)]">
        {learned?.company}
      </h2>
      {learned?.source && (
        <p className="mt-1 text-[12.5px] text-[#9CA3AF]">{learned.source}</p>
      )}

      {brand.category && (
        <div className="mt-5 rounded-xl border border-[#E8E8EC] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9CA3AF]">
            Category
          </p>
          <p className="mt-1 text-[15px] font-semibold text-[#0D0D0D]">{brand.category}</p>
          {(brand.category_is_not?.length ?? 0) > 0 && (
            <p className="mt-1 text-[12.5px] text-[#72727E]">
              Not: {brand.category_is_not!.join(' · ')}
            </p>
          )}
          {brand.primary_message && (
            <p className="mt-3 border-t border-[#F1F1F4] pt-3 text-[14px] text-[#0D0D0D]">
              &ldquo;{brand.primary_message}&rdquo;
            </p>
          )}
        </div>
      )}

      {stated.length > 0 && (
        <div className="mt-4 overflow-hidden rounded-xl border border-[#E8E8EC] bg-white">
          {stated.map((f, i) => (
            <div
              key={f.label + i}
              className="flex flex-col gap-1 border-b border-[#F1F1F4] px-4 py-3 last:border-b-0 sm:flex-row sm:gap-4"
            >
              <p className="w-44 shrink-0 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">
                {f.label || 'Fact'}
              </p>
              <div>
                <p className="text-[13.5px] leading-relaxed text-[#0D0D0D]">{f.value}</p>
                {f.origin && ORIGIN_LABEL[f.origin] && (
                  <p className="mt-0.5 text-[11px] text-[#7c3aed]">{ORIGIN_LABEL[f.origin]}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Answerable right here - "tell Alex" was the only way in, and a gap nobody thought
          to mention stayed open for good. */}
      <div className="mt-6 max-w-xl">
        {gaps.length > 0 && <GapForm gaps={gaps} onSaved={setLearned} />}

        {questions.length > 0 && (
          <div className="mb-6 space-y-3">
            {questions.map(q => (
              <QuestionRow
                key={q.id}
                id={q.id}
                question={q.question}
                onAnswered={() => setLearned(prev => prev && {
                  ...prev,
                  open_questions: (prev.open_questions ?? []).filter(x => x.id !== q.id),
                })}
              />
            ))}
          </div>
        )}

        <DocumentUpload documents={learned?.documents ?? []} onChanged={setLearned} />
      </div>

      {(learned?.competitors.length ?? 0) > 0 && (
        <div className="mt-4 rounded-xl border border-[#E8E8EC] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9CA3AF]">
            Competitors researched
          </p>
          <div className="mt-2 space-y-2">
            {learned!.competitors.map(c => (
              <div key={c.domain}>
                <p className="text-[13.5px] font-semibold text-[#0D0D0D]">
                  {c.name} <span className="font-normal text-[#9CA3AF]">{c.domain}</span>
                </p>
                <p className="text-[12.5px] leading-relaxed text-[#72727E]">{c.what_they_do}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
