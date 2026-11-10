'use client'

/**
 * Onboarding step: what we read off the site, with its gaps answerable right here.
 *
 * The crawl leaves a fact sheet with holes in it - "Pricing: not stated" - and until now the
 * only way to fill one was to think of telling Alex in chat. Every writer and the comment
 * classifier answer from this sheet, so a hole left open on day one is a question the team
 * holds back for weeks. Here each gap is a field, a document upload covers the site the
 * crawler could not read, and open questions are answered in place.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, Check, FileText, Loader2, Trash2, Upload } from 'lucide-react'

import { useAuthToken } from '@/hooks/useAuthToken'
import { alexApi } from '@/lib/api/alex.api'
import {
  apiErrorMessage,
  onboardingApi,
  type LearnedFact,
  type OnboardingLearned,
} from '@/lib/api/onboarding.api'
import { inputClass, textareaClass } from '@/components/features/company/CompanyProfileFields'

const ACCEPT = '.pdf,.docx,.pptx,.txt,.md,.csv'

const ORIGIN_LABEL: Record<string, string> = {
  site: 'From your site',
  founder: 'You told us',
  document: 'From a document',
  profile: 'From signup',
}

export function FactsReview() {
  const { getToken } = useAuthToken()
  const [learned, setLearned] = useState<OnboardingLearned | null>(null)
  const [loadError, setLoadError] = useState('')
  const [lookingForRivals, setLookingForRivals] = useState(true)

  // Poll while the site is still being read, the same way the knowledge page does. Rivals are
  // found by a search that starts alongside the reading and usually lands a little later, so
  // the poll also continues - for about a minute and a half - until there are some to show.
  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let rivalPolls = 0
    const read = async () => {
      try {
        const token = await getToken()
        if (!token || !alive) return
        const data = await onboardingApi.learned(token)
        if (!alive) return
        setLearned(data)
        setLoadError('')
        rivalPolls += 1
        const waitingForRivals = data.competitors.length === 0 && rivalPolls < 16
        setLookingForRivals(waitingForRivals)
        if (data.status === 'working' || waitingForRivals) timer = setTimeout(read, 6000)
      } catch (e) {
        if (alive) setLoadError(apiErrorMessage(e, 'Could not load what we read.'))
      }
    }
    void read()
    return () => { alive = false; if (timer) clearTimeout(timer) }
  }, [getToken])

  const facts = learned?.facts ?? []
  const stated = facts.filter(f => f.stated)
  const gaps = learned?.gaps ?? []
  const questions = learned?.open_questions ?? []
  const documents = learned?.documents ?? []
  const rivals = learned?.competitors ?? []

  return (
    <div className="max-w-[1100px]" data-testid="facts-review">
      <div className="mb-6">
        <h1 className="zv-title">What we <em>read</em> about you</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[#5F5A6E]">
          Your team answers customers and writes copy from these facts. Fill in what your site
          does not say - it takes a minute and saves weeks of guessing.
        </p>
      </div>

      {loadError && <ErrorLine message={loadError} />}

      {learned?.status === 'working' && (
        <div className="mb-4 flex items-center gap-2 rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-white px-4 py-3">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#5B3DF5]" />
          <p className="text-[13px] font-semibold text-[#1D1A2B]">
            Reading {learned.site.replace(/^https?:\/\//, '')}…
          </p>
          <p className="ml-auto text-[12px] text-[#5F5A6E]">You can upload a document meanwhile</p>
        </div>
      )}

      {gaps.length > 0 && (
        <GapForm gaps={gaps} onSaved={setLearned} />
      )}

      {questions.length > 0 && (
        <Section title="Questions for you">
          <div className="space-y-3">
            {questions.map(q => (
              <QuestionRow
                key={q.id}
                question={q.question}
                id={q.id}
                onAnswered={() => setLearned(prev => prev && {
                  ...prev,
                  open_questions: (prev.open_questions ?? []).filter(x => x.id !== q.id),
                })}
              />
            ))}
          </div>
        </Section>
      )}

      <DocumentUpload documents={documents} onChanged={setLearned} />

      {(rivals.length > 0 || (lookingForRivals && learned?.status !== 'nothing_to_read')) && (
        <Section title={rivals.length > 0 ? `Who you are up against (${rivals.length})` : 'Who you are up against'}>
          {rivals.length === 0 ? (
            <div className="flex items-center gap-2 rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-white px-4 py-3" data-testid="rivals-searching">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#5B3DF5]" />
              <p className="text-[13px] font-semibold text-[#1D1A2B]">Looking for companies you are compared with…</p>
            </div>
          ) : (
            <>
              <div className="overflow-hidden rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-white" data-testid="rivals">
                {rivals.map(r => (
                  <div key={r.name} className="border-b border-[#F1EFF4] px-4 py-3 last:border-b-0">
                    <p className="text-[13.5px] font-semibold text-[#1D1A2B]">
                      {r.url ? (
                        <a href={r.url} target="_blank" rel="noreferrer" className="hover:text-[#5B3DF5] hover:underline">{r.name}</a>
                      ) : r.name}
                      {r.domain && <span className="ml-2 text-[11.5px] font-medium text-[#9CA3AF]">{r.domain}</span>}
                    </p>
                    {r.what_they_do && <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#5F5A6E]">{r.what_they_do}</p>}
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-[#9CA3AF]">
                Found by searching the web, so treat them as proposals. Your playbook&apos;s competitor
                document is written from these, and you can edit it in the playbook below.
              </p>
            </>
          )}
        </Section>
      )}

      {stated.length > 0 && (
        <Section title={`What we know (${stated.length})`}>
          <div className="overflow-hidden rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-white">
            {stated.map((f, i) => <FactRow key={`${f.label}-${i}`} fact={f} />)}
          </div>
        </Section>
      )}

      {learned?.status === 'nothing_to_read' && stated.length === 0 && (
        <p className="mt-4 text-[13px] text-[#5F5A6E]">
          No website to read - upload a one-pager or pricing sheet above so your team has
          something real to work from.
        </p>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.5px] text-[#3F3F46]">
        {title}
      </p>
      {children}
    </section>
  )
}

function ErrorLine({ message }: { message: string }) {
  return (
    <div className="mt-2 flex items-start gap-2 rounded-[10px] border-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-3 py-2" role="alert">
      <AlertCircle size={14} className="mt-0.5 shrink-0 text-[#EF4444]" />
      <p className="text-[12.5px] font-medium text-[#B91C1C]">{message}</p>
    </div>
  )
}

function FactRow({ fact }: { fact: LearnedFact }) {
  return (
    <div className="flex flex-col gap-1 border-b border-[#F1EFF4] px-4 py-3 last:border-b-0 sm:flex-row sm:gap-4">
      <p className="w-36 shrink-0 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#9CA3AF]">
        {fact.label || 'Fact'}
      </p>
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] leading-relaxed text-[#1D1A2B]">{fact.value}</p>
        {fact.origin && fact.origin !== 'site' && (
          <p className="mt-0.5 text-[11px] text-[#5B3DF5]">{ORIGIN_LABEL[fact.origin] ?? fact.source}</p>
        )}
      </div>
    </div>
  )
}

// ─── Gaps ─────────────────────────────────────────────────────────────────────

export function GapForm({ gaps, onSaved }: { gaps: string[]; onSaved: (l: OnboardingLearned) => void }) {
  const { getToken } = useAuthToken()
  const [values, setValues] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedCount, setSavedCount] = useState(0)

  const filled = gaps
    .map(label => ({ label, answer: (values[label] ?? '').trim() }))
    .filter(a => a.answer)

  const save = async () => {
    if (filled.length === 0 || saving) return
    setSaving(true)
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      const next = await onboardingApi.answerGaps(token, filled)
      setSavedCount(filled.length)
      setValues({})
      onSaved(next)
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not save those answers. Try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Section title="Your site does not say">
      <div className="rounded-[12px] border-[1.5px] border-[#F0E3BE] bg-[#FDF8EC] p-4" data-testid="gap-form">
        <div className="space-y-3">
          {gaps.map(label => (
            <label key={label} className="block">
              <span className="mb-1 block text-[12.5px] font-semibold text-[#5f4d1a]">{label}</span>
              <input
                className={inputClass}
                value={values[label] ?? ''}
                placeholder={`e.g. what you would tell a customer about ${label.toLowerCase()}`}
                maxLength={600}
                onChange={e => setValues(v => ({ ...v, [label]: e.target.value }))}
              />
            </label>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={filled.length === 0 || saving}
            className="flex h-9 items-center gap-2 rounded-[10px] bg-[#1D1A2B] px-4 text-[12.5px] font-bold text-white transition hover:bg-black disabled:opacity-40"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            Save {filled.length > 0 ? `${filled.length} answer${filled.length > 1 ? 's' : ''}` : 'answers'}
          </button>
          {savedCount > 0 && !saving && (
            <span className="flex items-center gap-1 text-[12px] font-semibold text-[#0B6B35]">
              <Check size={13} /> Saved {savedCount} - your team writes with it now
            </span>
          )}
        </div>
        <p className="mt-2 text-[11.5px] text-[#8a6d1f]">
          Leave any you are not ready to answer. Saved exactly as you type it.
        </p>
        {error && <ErrorLine message={error} />}
      </div>
    </Section>
  )
}

// ─── Open questions ───────────────────────────────────────────────────────────

export function QuestionRow({ id, question, onAnswered }: {
  id: string; question: string; onAnswered: () => void
}) {
  const { getToken } = useAuthToken()
  const [answer, setAnswer] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const send = async () => {
    if (!answer.trim() || sending) return
    setSending(true)
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      await alexApi.answerQuestion(token, id, answer.trim())
      onAnswered()
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not send that. Try again.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="rounded-[12px] border-[1.5px] border-[#E7E2EF] bg-white p-4">
      <p className="text-[13.5px] leading-relaxed text-[#1D1A2B]">{question}</p>
      <textarea
        className={`${textareaClass} mt-2`}
        rows={2}
        value={answer}
        maxLength={4000}
        placeholder="Your answer"
        onChange={e => setAnswer(e.target.value)}
      />
      <button
        type="button"
        onClick={send}
        disabled={!answer.trim() || sending}
        className="mt-2 flex h-9 items-center gap-2 rounded-[10px] bg-[#1D1A2B] px-4 text-[12.5px] font-bold text-white transition hover:bg-black disabled:opacity-40"
      >
        {sending && <Loader2 size={13} className="animate-spin" />}
        Answer
      </button>
      {error && <ErrorLine message={error} />}
    </div>
  )
}

// ─── Documents ────────────────────────────────────────────────────────────────

export function DocumentUpload({ documents, onChanged }: {
  documents: string[]; onChanged: (l: OnboardingLearned) => void
}) {
  const { getToken } = useAuthToken()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [lastRead, setLastRead] = useState<{ filename: string; facts: string[] } | null>(null)
  const [dragging, setDragging] = useState(false)

  const upload = async (file: File | undefined) => {
    if (!file || busy) return
    setBusy(file.name)
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      const out = await onboardingApi.uploadDocument(token, file)
      setLastRead({ filename: out.filename, facts: out.facts })
      onChanged(out.learned)
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not read that file. Try again.'))
    } finally {
      setBusy(null)
      if (input.current) input.current.value = ''
    }
  }

  const remove = async (filename: string) => {
    if (busy) return
    setBusy(filename)
    setError('')
    try {
      const token = await getToken()
      if (!token) return
      onChanged(await onboardingApi.removeDocument(token, filename))
      if (lastRead?.filename === filename) setLastRead(null)
    } catch (e) {
      setError(apiErrorMessage(e, 'Could not remove that document.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <Section title="Add a document">
      <div
        data-testid="document-drop"
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); void upload(e.dataTransfer.files?.[0]) }}
        className={`flex flex-col items-center rounded-[12px] border-[1.5px] border-dashed px-4 py-5 text-center transition ${
          dragging ? 'border-[#5B3DF5] bg-[#F1EDFF]' : 'border-[#DDD4FB] bg-white'
        }`}
      >
        {busy && !documents.includes(busy) ? (
          <>
            <Loader2 size={20} className="animate-spin text-[#5B3DF5]" />
            <p className="mt-2 text-[13px] font-semibold text-[#1D1A2B]">Reading {busy}…</p>
            <p className="text-[11.5px] text-[#5F5A6E]">Takes up to half a minute</p>
          </>
        ) : (
          <>
            <Upload size={20} className="text-[#5B3DF5]" />
            <p className="mt-2 text-[13px] font-semibold text-[#1D1A2B]">
              Pitch deck, pricing sheet or one-pager
            </p>
            <p className="text-[11.5px] text-[#5F5A6E]">PDF, Word, PowerPoint, text or CSV · up to 10 MB</p>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="mt-3 rounded-[10px] border-[1.5px] border-[#E7E2EF] px-3 py-1.5 text-[12.5px] font-semibold text-[#1D1A2B] transition hover:border-[#5B3DF5]"
            >
              Choose file
            </button>
          </>
        )}
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          className="hidden"
          data-testid="document-input"
          onChange={e => void upload(e.target.files?.[0])}
        />
      </div>

      {error && <ErrorLine message={error} />}

      {lastRead && (
        <div className="mt-3 rounded-[12px] border-[1.5px] border-[#CDEBD8] bg-[#F1FAF4] p-3" data-testid="document-result">
          <p className="text-[12.5px] font-semibold text-[#0B6B35]">
            Read {lastRead.facts.length} fact{lastRead.facts.length === 1 ? '' : 's'} from {lastRead.filename}
          </p>
          <ul className="mt-1 list-disc pl-5 text-[12.5px] leading-relaxed text-[#1D1A2B]">
            {lastRead.facts.slice(0, 6).map(f => <li key={f}>{f}</li>)}
          </ul>
        </div>
      )}

      {documents.length > 0 && (
        <div className="mt-3 space-y-2">
          {documents.map(name => (
            <div key={name} className="flex items-center gap-2 rounded-[10px] border-[1.5px] border-[#E7E2EF] bg-white px-3 py-2">
              <FileText size={14} className="text-[#5B3DF5]" />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-[#1D1A2B]">{name}</span>
              <button
                type="button"
                aria-label={`Remove ${name}`}
                onClick={() => void remove(name)}
                disabled={!!busy}
                className="rounded-md p-1 text-[#9CA3AF] transition hover:bg-[#FEF2F2] hover:text-[#EF4444] disabled:opacity-40"
              >
                {busy === name ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
              </button>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}
