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

    // `required` on the checkbox is bypassed by noValidate, so it is checked here -
    // an application stored without a recorded basis is the thing this prevents.
    if (!raw.get('consent')) {
      setError('Please tick the box to confirm we may store and review your application.')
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
    // Sent only when answered. An empty box is "did not say", and the server records
    // that as unknown rather than as zero years.
    const years = String(raw.get('experience_years') ?? '').trim()
    if (years) payload.set('experience_years', years)
    // Sent under their own prefix so the server can lift them into a separate table
    // rather than ever merging them into the applicant's profile.
    for (const field of ['gender', 'race_ethnicity', 'disability', 'veteran_status']) {
      const answer = String(raw.get(`demographic_${field}`) ?? '').trim()
      if (answer) payload.set(`demographic_${field}`, answer)
    }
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
          <label htmlFor="experience_years">Years of experience</label>
          <input
            id="experience_years"
            name="experience_years"
            type="number"
            min={0}
            max={60}
            step={0.5}
            inputMode="decimal"
            placeholder="e.g. 4"
          />
          <span className="apply-form__hint">Leave it blank if it doesn&rsquo;t apply.</span>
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

      {/* Voluntary, separated from the application, and stored apart from it. The
          answers never reach the screening tool or the hiring team - which is only
          worth saying because it is enforced in the schema, not by convention. */}
      <details className="apply-form__eeo">
        <summary>Equal opportunity questions (optional)</summary>
        <p className="apply-form__hint">
          These answers are stored separately from your application. They are never shown
          to the automated screening, never shown to the people deciding, and are used
          only to check that the hiring process treats groups equally. Skipping them
          affects nothing.
        </p>

        <div className="apply-form__pair">
          <div className="apply-form__row">
            <label htmlFor="demographic_gender">Gender</label>
            <select id="demographic_gender" name="demographic_gender" defaultValue="">
              <option value="">Prefer not to say</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="non_binary">Non-binary</option>
              <option value="self_describe">Prefer to self-describe</option>
              <option value="declined">Decline to answer</option>
            </select>
          </div>
          <div className="apply-form__row">
            <label htmlFor="demographic_race_ethnicity">Race / ethnicity</label>
            <select
              id="demographic_race_ethnicity"
              name="demographic_race_ethnicity"
              defaultValue=""
            >
              <option value="">Prefer not to say</option>
              <option value="asian">Asian</option>
              <option value="black">Black or African descent</option>
              <option value="hispanic_latino">Hispanic or Latino</option>
              <option value="middle_eastern_north_african">Middle Eastern or North African</option>
              <option value="native_indigenous">Native or Indigenous</option>
              <option value="white">White</option>
              <option value="two_or_more">Two or more</option>
              <option value="declined">Decline to answer</option>
            </select>
          </div>
        </div>

        <div className="apply-form__pair">
          <div className="apply-form__row">
            <label htmlFor="demographic_disability">Disability</label>
            <select id="demographic_disability" name="demographic_disability" defaultValue="">
              <option value="">Prefer not to say</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
              <option value="declined">Decline to answer</option>
            </select>
          </div>
          <div className="apply-form__row">
            <label htmlFor="demographic_veteran_status">Veteran status</label>
            <select
              id="demographic_veteran_status"
              name="demographic_veteran_status"
              defaultValue=""
            >
              <option value="">Prefer not to say</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
              <option value="declined">Decline to answer</option>
            </select>
          </div>
        </div>
      </details>

      <div className="apply-form__consent">
        <label htmlFor="consent">
          <input id="consent" name="consent" type="checkbox" required />
          <span>
            I agree that my application, including my résumé, may be stored and reviewed —
            including by automated screening — so I can be considered for this role. I can
            ask for it to be deleted at any time.
          </span>
        </label>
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
