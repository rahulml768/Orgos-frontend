'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { warmBackend } from '@/lib/warmBackend'

type Props = {
  /** Whose careers page this is. Carried from the URL so the application lands in the
   *  right workspace's pipeline - the applicant never picks a company. */
  company: string
  /** The role being applied to. The applicant never picks a requisition id either - the
   *  slug is the only handle the public endpoint accepts. */
  slug: string
  roleTitle: string
}

const RAW_API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1'
const API = RAW_API.replace(/\/$/, '').endsWith('/api/v1')
  ? RAW_API.replace(/\/$/, '')
  : `${RAW_API.replace(/\/$/, '')}/api/v1`

const MAX_RESUME_BYTES = 10 * 1024 * 1024

/**
 * Apply in the browser → public hiring API.
 *
 * A Server Action + résumé used to soft-navigate the whole careers page into
 * Chrome's "This page couldn't load" when the upload exceeded the action body
 * limit or the action round-trip failed. Multipart from the client keeps the
 * page mounted and surfaces a normal error message instead.
 */
export function ApplyForm({ company, slug, roleTitle }: Props) {
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)
  const [receiptEmail, setReceiptEmail] = useState<
    'sent' | 'failed' | 'skipped' | 'already' | ''
  >('')
  const [error, setError] = useState('')

  useEffect(() => {
    warmBackend()
  }, [])

  async function postApply(payload: FormData): Promise<Response> {
    return fetch(
      `${API}/hiring/public/${encodeURIComponent(company)}/jobs/${encodeURIComponent(slug)}/apply`,
      { method: 'POST', body: payload },
    )
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setPending(true)

    const form = e.currentTarget
    const raw = new FormData(form)

    // Honeypot - bots fill this; look successful and store nothing.
    if (String(raw.get('website') ?? '').trim()) {
      setReceiptEmail('skipped')
      setDone(true)
      setPending(false)
      return
    }

    const name = String(raw.get('name') ?? '').trim()
    const email = String(raw.get('email') ?? '').trim()
    if (!name) {
      setError('Please tell us your name.')
      setPending(false)
      return
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.')
      setPending(false)
      return
    }

    const resume = raw.get('resume')
    if (resume instanceof File && resume.size > 0) {
      const fname = resume.name.toLowerCase()
      const okExt = ['.pdf', '.doc', '.docx', '.odt', '.rtf', '.txt', '.md'].some(ext =>
        fname.endsWith(ext),
      )
      if (!okExt) {
        setError('Attach a PDF, Word, ODT, RTF or text résumé — that file type is not accepted.')
        setPending(false)
        return
      }
      if (resume.size > MAX_RESUME_BYTES) {
        setError(`Please attach a résumé under ${MAX_RESUME_BYTES / (1024 * 1024)} MB.`)
        setPending(false)
        return
      }
    }

    const payload = new FormData()
    payload.set('name', name)
    payload.set('email', email)
    payload.set('phone', String(raw.get('phone') ?? '').trim())
    payload.set('location', String(raw.get('location') ?? '').trim())
    payload.set('cover_note', String(raw.get('cover_note') ?? '').trim())
    const links = [raw.get('portfolio'), raw.get('linkedin')]
      .map(v => String(v ?? '').trim())
      .filter(Boolean)
    for (const link of links) payload.append('links', link)
    if (resume instanceof File && resume.size > 0) {
      payload.set('resume', resume, resume.name)
    }

    try {
      warmBackend()
      let res: Response
      try {
        res = await postApply(payload)
      } catch (first) {
        // Render free-tier cold start / brief outage: wait and retry once.
        console.warn('careers apply first attempt failed, retrying', first)
        await new Promise(r => setTimeout(r, 4000))
        res = await postApply(payload)
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { message?: string }
        if (res.status >= 500 || res.status === 502 || res.status === 503) {
          setError(
            body?.message
              ?? 'Our server is waking up or temporarily down. Wait ~30 seconds and try Apply again.',
          )
        } else {
          setError(body?.message ?? 'We could not submit that. Please try again.')
        }
        return
      }
      const body = await res.json().catch(() => ({})) as {
        data?: { receipt_email?: string; duplicate?: boolean }
      }
      const receipt = body?.data?.receipt_email
      if (
        receipt === 'sent' ||
        receipt === 'failed' ||
        receipt === 'skipped' ||
        receipt === 'already'
      ) {
        setReceiptEmail(receipt)
      } else if (body?.data?.duplicate) {
        setReceiptEmail('already')
      } else {
        setReceiptEmail('skipped')
      }
      setDone(true)
    } catch (err) {
      console.error('careers application failed', err)
      setError(
        'Could not reach the server (it may be asleep or offline). Wait ~30 seconds and try Apply again.',
      )
    } finally {
      setPending(false)
    }
  }

  if (done) {
    const emailLine =
      receiptEmail === 'sent'
        ? 'A confirmation is on its way to the email you gave us — check spam if you do not see it in a few minutes.'
        : receiptEmail === 'already'
          ? 'We already have an application from this email for this role — no second confirmation was sent.'
          : 'If it looks like a fit, we will reply to the email you gave us.'
    return (
      <div className="apply-form apply-form--done" role="status" aria-live="polite">
        <h3>Application received.</h3>
        <p>
          Our HR department reads every application for {roleTitle}. {emailLine}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="apply-form" noValidate>
      <div className="apply-form__pair">
        <div className="apply-form__row">
          <label htmlFor="name">
            Name <span aria-hidden="true">*</span>
          </label>
          <input id="name" name="name" type="text" required autoComplete="name" placeholder="Your name" />
        </div>
        <div className="apply-form__row">
          <label htmlFor="email">
            Email <span aria-hidden="true">*</span>
          </label>
          <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@email.com" />
        </div>
      </div>

      <div className="apply-form__pair">
        <div className="apply-form__row">
          <label htmlFor="phone">Phone</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="Optional" />
        </div>
        <div className="apply-form__row">
          <label htmlFor="location">Where you&rsquo;re based</label>
          <input id="location" name="location" type="text" placeholder="City, country" />
        </div>
      </div>

      <div className="apply-form__pair">
        <div className="apply-form__row">
          <label htmlFor="linkedin">LinkedIn</label>
          <input id="linkedin" name="linkedin" type="url" placeholder="https://linkedin.com/in/…" />
        </div>
        <div className="apply-form__row">
          <label htmlFor="portfolio">Portfolio / GitHub</label>
          <input id="portfolio" name="portfolio" type="url" placeholder="https://…" />
        </div>
      </div>

      <div className="apply-form__row">
        <label htmlFor="resume">Résumé</label>
        <input
          id="resume"
          name="resume"
          type="file"
          className="apply-form__file"
          accept=".pdf,.doc,.docx,.odt,.rtf,.txt,.md"
        />
        <span className="apply-form__hint">PDF, Word, ODT, RTF or text · up to 10 MB</span>
      </div>

      <div className="apply-form__row">
        <label htmlFor="cover_note">Why this role?</label>
        <textarea
          id="cover_note"
          name="cover_note"
          rows={5}
          placeholder="A few lines on what you've built and why this one interests you. Links to real work beat a list of tools."
        />
      </div>

      <div className="demo-form__hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" className="apply-form__submit" disabled={pending}>
        {pending ? 'Sending…' : `Apply for ${roleTitle}`}
      </button>

      {error && (
        <p className="demo-form__error" role="alert" aria-live="polite">
          {error}
        </p>
      )}
      <p className="demo-form__note">
        We use this only to consider your application. No newsletter, no sharing.
      </p>
    </form>
  )
}
