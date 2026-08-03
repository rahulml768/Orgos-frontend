'use client'

import { useActionState } from 'react'
import { submitApplication, type ApplyFormState } from '../careers/actions'

const initialState: ApplyFormState = { ok: false, message: '' }

type Props = {
  /** Whose careers page this is. Carried from the URL so the application lands in the
   *  right workspace's pipeline - the applicant never picks a company. */
  company: string
  /** The role being applied to. The applicant never picks a requisition id either - the
   *  slug is the only handle the public endpoint accepts. */
  slug: string
  roleTitle: string
}

export function ApplyForm({ company, slug, roleTitle }: Props) {
  const [state, formAction, pending] = useActionState(submitApplication, initialState)

  if (state.ok) {
    return (
      <div className="apply-form apply-form--done" role="status" aria-live="polite">
        <h3>Application received.</h3>
        <p>
          Someone on the hiring team reads every application for {roleTitle}. If it looks
          like a fit, we&rsquo;ll reply to the email you gave us - and a confirmation is on
          its way there now.
        </p>
      </div>
    )
  }

  return (
    <form action={formAction} className="apply-form" noValidate>
      <input type="hidden" name="company" value={company} />
      <input type="hidden" name="slug" value={slug} />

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
          <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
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

      {/* Honeypot - hidden from people, irresistible to bots. */}
      <div className="demo-form__hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" className="apply-form__submit" disabled={pending}>
        {pending ? 'Sending…' : `Apply for ${roleTitle}`}
      </button>

      {state.message && !state.ok && (
        <p className="demo-form__error" role="alert" aria-live="polite">
          {state.message}
        </p>
      )}
      <p className="demo-form__note">
        We use this only to consider your application. No newsletter, no sharing.
      </p>
    </form>
  )
}
