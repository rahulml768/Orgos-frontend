'use client'

/**
 * Offer letters for one candidate.
 *
 * The rule the whole flow is built around: nothing is guessed. A term left blank comes
 * back from the API in `missing_fields`, is shown here as an explicit gap, and the Send
 * button stays disabled until a person supplies it. There is deliberately no "use a
 * standard package" shortcut - the letter is the one thing a candidate reads as a
 * promise, and a plausible number is worse than an obvious blank.
 */

import { useState } from 'react'
import { X, FileText, AlertTriangle, Send, Check, Ban } from 'lucide-react'
import type { OfferLetter } from '@/lib/api/hiring.api'

const inputCls = 'w-full rounded-[9px] border border-[#EBEBED] px-3 py-2 text-[13px] text-[#0D0D0D] outline-none focus:border-[#0D0D0D]'
const labelCls = 'mb-1 block text-[11.5px] font-semibold text-[#374151]'

const STATUS_STYLE: Record<OfferLetter['status'], string> = {
  draft: 'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]',
  sent: 'bg-sky-50 text-sky-700 border-sky-200',
  accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  declined: 'bg-red-50 text-red-600 border-red-200',
  withdrawn: 'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]',
}

type Props = {
  candidateName: string
  offers: OfferLetter[]
  onDraft: (terms: Record<string, unknown>) => Promise<void>
  onPreview: (offerId: string) => Promise<void>
  onSend: (offerId: string) => Promise<void>
  onRespond: (offerId: string, accepted: boolean, note: string) => Promise<void>
  onClose: () => void
}

export function OfferLetterModal({
  candidateName, offers, onDraft, onPreview, onSend, onRespond, onClose,
}: Props) {
  const latest = offers[0] ?? null
  const [showForm, setShowForm] = useState(offers.length === 0)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: '', employment_type: 'Full-time', start_date: '',
    salary_amount: '', salary_currency: 'INR', salary_period: 'year',
    equity: '', bonus: '', location: '', reporting_to: '', expires_on: '', notes: '',
  })
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div className="max-h-[88vh] w-full max-w-[600px] overflow-y-auto rounded-[14px] bg-white p-5 shadow-xl"
        onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-[#0D0D0D]">Offer letter</h3>
            <p className="text-[11.5px] text-[#9CA3AF]">{candidateName}</p>
          </div>
          <button onClick={onClose} className="text-[#9CA3AF] hover:text-[#0D0D0D]"><X size={16} /></button>
        </div>

        {/* Existing versions. A renegotiated offer is v2, so what the candidate already
            read stays on record rather than being rewritten under them. */}
        {offers.length > 0 && (
          <div className="mb-4 space-y-1.5">
            {offers.map(o => (
              <div key={o.id} className="rounded-[10px] border border-[#EBEBED] px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-[#0D0D0D]">
                    Version {o.version}
                    {o.terms.salary_amount != null && (
                      <span className="ml-2 font-normal text-[#6B7280]">
                        {String(o.terms.salary_currency ?? '')} {Number(o.terms.salary_amount).toLocaleString()}
                        /{String(o.terms.salary_period ?? 'year')}
                      </span>
                    )}
                  </span>
                  <span className={`rounded-full border px-1.5 py-px text-[9.5px] font-semibold ${STATUS_STYLE[o.status]}`}>
                    {o.status}
                  </span>
                </div>

                {o.missing_fields.length > 0 && (
                  <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-amber-700">
                    <AlertTriangle size={11} className="mt-px shrink-0" />
                    Left blank on purpose: {o.missing_fields.join(', ')}. Nothing here is guessed -
                    fill these in and draft a new version before sending.
                  </p>
                )}

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <button onClick={() => onPreview(o.id)}
                    className="flex items-center gap-1 rounded-[7px] border border-[#E8E8EC] px-2.5 py-1 text-[11px] font-medium text-[#374151] hover:bg-[#FAFAFA]">
                    <FileText size={11} /> Preview
                  </button>
                  {o.status === 'draft' && (
                    <button
                      disabled={o.missing_fields.length > 0}
                      title={o.missing_fields.length ? 'The letter still has visible gaps' : undefined}
                      onClick={() => onSend(o.id)}
                      className="flex items-center gap-1 rounded-[7px] bg-[#0D0D0D] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#26262B] disabled:opacity-40">
                      <Send size={11} /> Mark as sent
                    </button>
                  )}
                  {o.status === 'sent' && (
                    <>
                      <button onClick={() => onRespond(o.id, true, '')}
                        className="flex items-center gap-1 rounded-[7px] bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700">
                        <Check size={11} /> Accepted
                      </button>
                      <button onClick={() => {
                        const note = window.prompt('Why did they decline? (optional)') ?? ''
                        onRespond(o.id, false, note)
                      }}
                        className="flex items-center gap-1 rounded-[7px] border border-[#E8E8EC] px-2.5 py-1 text-[11px] font-medium text-red-500 hover:bg-red-50">
                        <Ban size={11} /> Declined
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {latest && !showForm && (
          <button onClick={() => setShowForm(true)}
            className="w-full rounded-[9px] border border-[#E8E8EC] py-2 text-[12px] font-medium text-[#374151] hover:bg-[#FAFAFA]">
            Draft version {latest.version + 1}
          </button>
        )}

        {showForm && (
          <div className="space-y-3 border-t border-[#F0F0F2] pt-4">
            <p className="text-[11.5px] text-[#9CA3AF]">
              Fill in only what has actually been agreed. Anything you leave blank stays blank
              in the letter and is listed as missing - it is never filled in for you.
            </p>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className={labelCls}>Role title</label>
                <input className={inputCls} value={form.title} onChange={set('title')}
                  placeholder="defaults to the requisition title" />
              </div>
              <div className="w-[140px]">
                <label className={labelCls}>Type</label>
                <input className={inputCls} value={form.employment_type} onChange={set('employment_type')} />
              </div>
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className={labelCls}>Start date</label>
                <input type="date" className={inputCls} value={form.start_date} onChange={set('start_date')} />
              </div>
              <div className="flex-1">
                <label className={labelCls}>Location</label>
                <input className={inputCls} value={form.location} onChange={set('location')} placeholder="Bengaluru / Remote" />
              </div>
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className={labelCls}>Salary</label>
                <input type="number" className={inputCls} value={form.salary_amount}
                  onChange={set('salary_amount')} placeholder="as agreed - never a guess" />
              </div>
              <div className="w-[100px]">
                <label className={labelCls}>Currency</label>
                <input className={inputCls} value={form.salary_currency} onChange={set('salary_currency')} />
              </div>
              <div className="w-[100px]">
                <label className={labelCls}>Per</label>
                <select className={inputCls} value={form.salary_period} onChange={set('salary_period')}>
                  <option value="year">year</option>
                  <option value="month">month</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className={labelCls}>Equity</label>
                <input className={inputCls} value={form.equity} onChange={set('equity')} placeholder="optional" />
              </div>
              <div className="flex-1">
                <label className={labelCls}>Bonus</label>
                <input className={inputCls} value={form.bonus} onChange={set('bonus')} placeholder="optional" />
              </div>
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className={labelCls}>Reporting to</label>
                <input className={inputCls} value={form.reporting_to} onChange={set('reporting_to')} placeholder="optional" />
              </div>
              <div className="flex-1">
                <label className={labelCls}>Offer valid until</label>
                <input type="date" className={inputCls} value={form.expires_on} onChange={set('expires_on')} />
              </div>
            </div>

            <div>
              <label className={labelCls}>Anything else the letter should say</label>
              <textarea className={`${inputCls} min-h-[70px] resize-y`} value={form.notes} onChange={set('notes')} />
            </div>

            <button
              disabled={saving}
              onClick={async () => {
                setSaving(true)
                try {
                  await onDraft(Object.fromEntries(
                    Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])
                      .filter(([, v]) => v !== ''),
                  ))
                  setShowForm(false)
                } finally { setSaving(false) }
              }}
              className="w-full rounded-[9px] bg-[#0D0D0D] py-2.5 text-[13px] font-semibold text-white hover:bg-[#26262B] disabled:opacity-50">
              {saving ? 'Drafting…' : 'Draft the letter'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
