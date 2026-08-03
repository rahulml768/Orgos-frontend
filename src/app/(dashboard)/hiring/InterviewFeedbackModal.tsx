'use client'

/**
 * The interview panel for one candidate.
 *
 * The behaviour that shapes this component: while you have not filed your own feedback,
 * the panel's is shown as sealed rows - who assessed, when, and nothing else. Reading a
 * colleague's "strong yes" before writing your own is how a panel quietly becomes one
 * opinion, and the backend enforces it, so the UI's job is to explain why rather than to
 * pretend the rows are not there.
 */

import { useState } from 'react'
import { Lock, Bot, User, X, Check } from 'lucide-react'
import type { FeedbackPanel, InterviewKit, Recommendation } from '@/lib/api/hiring.api'

const REC_LABEL: Record<Recommendation, string> = {
  strong_yes: 'Strong yes', yes: 'Yes', no: 'No', strong_no: 'Strong no',
}
const REC_STYLE: Record<Recommendation, string> = {
  strong_yes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  yes: 'bg-emerald-50/60 text-emerald-700 border-emerald-100',
  no: 'bg-red-50/60 text-red-600 border-red-100',
  strong_no: 'bg-red-50 text-red-600 border-red-200',
}

const inputCls = 'w-full rounded-[9px] border border-[#EBEBED] px-3 py-2 text-[13px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D]'
const labelCls = 'mb-1 block text-[11.5px] font-semibold text-[#374151]'

type Props = {
  candidateName: string
  panel: FeedbackPanel
  kit: InterviewKit
  /** Who is filing. Empty means "reading as whoever runs the process", which is not
   *  subject to the lock. */
  interviewer: string
  onInterviewerChange: (name: string) => void
  onSubmit: (body: {
    interviewer: string
    round?: string
    overall_score?: number
    recommendation?: Recommendation
    competencies?: { name: string; score?: number | null; notes?: string }[]
    notes?: string
  }) => Promise<void>
  onClose: () => void
}

export function InterviewFeedbackModal({
  candidateName, panel, kit, interviewer, onInterviewerChange, onSubmit, onClose,
}: Props) {
  const [round, setRound] = useState('')
  const [score, setScore] = useState('')
  const [rec, setRec] = useState<Recommendation | ''>('')
  const [notes, setNotes] = useState('')
  const [ratings, setRatings] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  // No reset effect: the parent keys this component by candidate, so switching candidates
  // remounts it and the form starts empty by construction rather than by cleanup.
  const competencies = kit.competencies ?? []

  const canSubmit = interviewer.trim() !== '' && (score !== '' || rec !== '')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div className="max-h-[88vh] w-full max-w-[620px] overflow-y-auto rounded-[14px] bg-white p-5 shadow-xl"
        onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-[#0D0D0D]">Interview panel</h3>
            <p className="text-[11.5px] text-[#9CA3AF]">{candidateName}</p>
          </div>
          <button onClick={onClose} className="text-[#9CA3AF] hover:text-[#0D0D0D]"><X size={16} /></button>
        </div>

        {/* Summary. Disagreement leads - it is the only thing about a panel that changes
            what a decision-maker should do next. */}
        {panel.summary && panel.summary.submissions > 0 && (
          <div className={`mb-4 rounded-[10px] px-3.5 py-3 ${panel.summary.split_decision ? 'bg-amber-50' : 'bg-[#FAFAFA]'}`}>
            <p className="text-[12.5px] font-semibold text-[#0D0D0D]">
              {panel.summary.verdict ?? `${panel.summary.submissions} assessment${panel.summary.submissions === 1 ? '' : 's'}`}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[#6B7280]">
              {panel.summary.median_score != null && `Median ${panel.summary.median_score}/10`}
              {panel.summary.score_spread != null && ` · spread ${panel.summary.score_spread}`}
              {panel.summary.split_decision && ' · the panel does not agree, so the scores are worth reading individually'}
            </p>
          </div>
        )}

        {panel.locked && (
          <div className="mb-4 flex items-start gap-2 rounded-[10px] border border-[#EBEBED] bg-[#FAFAFA] px-3.5 py-3">
            <Lock size={13} className="mt-px shrink-0 text-[#9CA3AF]" />
            <p className="text-[11.5px] text-[#6B7280]">{panel.lock_reason}</p>
          </div>
        )}

        <div className="mb-5 space-y-1.5">
          {panel.feedback.map((f, i) => (
            <div key={f.id ?? i} className="rounded-[10px] border border-[#EBEBED] px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0D0D0D]">
                  {f.interviewer_type === 'agent' ? <Bot size={12} className="text-[#9CA3AF]" /> : <User size={12} className="text-[#9CA3AF]" />}
                  {f.interviewer}
                  {f.round && <span className="text-[11px] font-normal text-[#9CA3AF]">· {f.round}</span>}
                </span>
                {f.hidden ? (
                  <span className="flex items-center gap-1 text-[10.5px] font-semibold text-[#9CA3AF]">
                    <Lock size={9} /> Sealed
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    {f.overall_score != null && (
                      <span className="text-[12px] font-bold text-[#0D0D0D]">{f.overall_score}/10</span>
                    )}
                    {f.recommendation && (
                      <span className={`rounded-full border px-1.5 py-px text-[9.5px] font-semibold ${REC_STYLE[f.recommendation]}`}>
                        {REC_LABEL[f.recommendation]}
                      </span>
                    )}
                  </span>
                )}
              </div>
              {!f.hidden && !!f.competencies?.length && (
                <div className="mt-2 space-y-1">
                  {f.competencies.map(c => (
                    <p key={c.name} className="text-[11px] text-[#6B7280]">
                      <span className="font-medium text-[#374151]">{c.name}</span>
                      {c.score != null && ` — ${c.score}/10`}
                      {c.notes && ` · ${c.notes}`}
                    </p>
                  ))}
                </div>
              )}
              {!f.hidden && f.notes && (
                <p className="mt-2 whitespace-pre-wrap text-[11.5px] leading-relaxed text-[#374151]">{f.notes}</p>
              )}
            </div>
          ))}
          {panel.feedback.length === 0 && (
            <p className="py-6 text-center text-[12px] text-[#9CA3AF]">
              Nobody has filed feedback for this candidate yet.
            </p>
          )}
        </div>

        {/* Filing your own */}
        <div className="border-t border-[#F0F0F2] pt-4">
          <h4 className="mb-3 text-[12.5px] font-semibold text-[#0D0D0D]">Your assessment</h4>
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="flex-1">
                <label className={labelCls}>Your name</label>
                <input className={inputCls} value={interviewer} placeholder="Who is assessing"
                  onChange={e => onInterviewerChange(e.target.value)} />
              </div>
              <div className="w-[150px]">
                <label className={labelCls}>Round</label>
                <input className={inputCls} value={round} placeholder="technical"
                  onChange={e => setRound(e.target.value)} />
              </div>
            </div>

            {competencies.length > 0 && (
              <div>
                <label className={labelCls}>Competencies (0-10)</label>
                <div className="space-y-1.5">
                  {competencies.map(c => (
                    <div key={c.name} className="flex items-center gap-2">
                      <span className="flex-1 truncate text-[12px] text-[#374151]" title={c.description}>{c.name}</span>
                      <input type="number" min={0} max={10} step={0.5}
                        className="w-[70px] rounded-[8px] border border-[#EBEBED] px-2 py-1 text-[12px] outline-none focus:border-[#0D0D0D]"
                        value={ratings[c.name] ?? ''}
                        onChange={e => setRatings(r => ({ ...r, [c.name]: e.target.value }))} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <div className="w-[110px]">
                <label className={labelCls}>Overall</label>
                <input type="number" min={0} max={10} step={0.5} className={inputCls}
                  value={score} onChange={e => setScore(e.target.value)} placeholder="0-10" />
              </div>
              <div className="flex-1">
                <label className={labelCls}>Hire?</label>
                {/* Never inferred from the score - if you did not say it, it is not recorded. */}
                <select className={inputCls} value={rec} onChange={e => setRec(e.target.value as Recommendation | '')}>
                  <option value="">No recommendation</option>
                  <option value="strong_yes">Strong yes</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                  <option value="strong_no">Strong no</option>
                </select>
              </div>
            </div>

            <div>
              <label className={labelCls}>Evidence behind your call</label>
              <textarea className={`${inputCls} min-h-[90px] resize-y`} value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="What they actually did or said that led you here." />
            </div>

            <button
              disabled={!canSubmit || saving}
              onClick={async () => {
                setSaving(true)
                try {
                  await onSubmit({
                    interviewer: interviewer.trim(),
                    round: round.trim() || undefined,
                    overall_score: score !== '' ? Number(score) : undefined,
                    recommendation: rec || undefined,
                    competencies: competencies
                      .filter(c => ratings[c.name] !== undefined && ratings[c.name] !== '')
                      .map(c => ({ name: c.name, score: Number(ratings[c.name]) })),
                    notes: notes.trim() || undefined,
                  })
                } finally { setSaving(false) }
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-[9px] bg-[#0D0D0D] py-2.5 text-[13px] font-semibold text-white hover:bg-[#26262B] disabled:opacity-50">
              <Check size={13} /> {saving ? 'Filing…' : panel.locked ? 'File mine and unlock the panel' : 'File my assessment'}
            </button>
            {!canSubmit && (
              <p className="text-[11px] text-[#9CA3AF]">
                Needs your name, and either a score or a recommendation.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
