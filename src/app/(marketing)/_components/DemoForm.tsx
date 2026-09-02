'use client'

import { useActionState, useEffect, useState } from 'react'
import { submitDemoRequest, type LeadFormState } from '../actions'

const initialState: LeadFormState = { ok: false, message: '' }

type Props = {
  /** Which page this form sits on - travels with the lead so the analyst can say
   *  which offer converted, not just "a form was filled". */
  sourceDetail?: string
  submitLabel?: string
}

export function DemoForm({ sourceDetail, submitLabel }: Props = {}) {
  const [state, formAction, pending] = useActionState(submitDemoRequest, initialState)
  // Whatever brought them here travels with the lead, so the team can tell which
  // campaign or post actually produced it instead of guessing later.
  const [utm, setUtm] = useState({
    source: '', medium: '', campaign: '', page: '/demo',
    gclid: '', gbraid: '', wbraid: '',
  })

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const readClick = (key: 'gclid' | 'gbraid' | 'wbraid') => {
      const fromUrl = q.get(key)
      if (fromUrl) {
        try { sessionStorage.setItem(`orgos_${key}`, fromUrl) } catch { /* ignore */ }
        return fromUrl
      }
      try { return sessionStorage.getItem(`orgos_${key}`) ?? '' } catch { return '' }
    }
    setUtm({
      source: q.get('utm_source') ?? '',
      medium: q.get('utm_medium') ?? '',
      campaign: q.get('utm_campaign') ?? '',
      page: sourceDetail ?? window.location.pathname,
      gclid: readClick('gclid'),
      gbraid: readClick('gbraid'),
      wbraid: readClick('wbraid'),
    })
  }, [sourceDetail])

  if (state.ok) {
    return (
      <div className="demo-form demo-form--done" role="status" aria-live="polite">
        <h3>Thanks - we&rsquo;ll be in touch shortly.</h3>
        <p>Someone from the team will reply to the email you gave us.</p>
      </div>
    )
  }

  return (
    <form action={formAction} className="demo-form" noValidate>
      <div className="demo-form__row">
        <label htmlFor="name">Name</label>
        <input id="name" name="name" type="text" autoComplete="name" placeholder="Your name" />
      </div>

      <div className="demo-form__row">
        <label htmlFor="email">
          Work email <span aria-hidden="true">*</span>
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@company.com"
        />
      </div>

      <div className="demo-form__row">
        <label htmlFor="company">Company</label>
        <input id="company" name="company" type="text" autoComplete="organization" placeholder="Company name" />
      </div>

      <div className="demo-form__row">
        <label htmlFor="message">What do you want to automate?</label>
        <textarea
          id="message"
          name="message"
          rows={3}
          placeholder="A line about your team and what you'd hand to an AI department"
        />
      </div>

      {/* Honeypot - hidden from people, irresistible to bots. */}
      <div className="demo-form__hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <input type="hidden" name="utm_source" value={utm.source} />
      <input type="hidden" name="utm_medium" value={utm.medium} />
      <input type="hidden" name="utm_campaign" value={utm.campaign} />
      <input type="hidden" name="gclid" value={utm.gclid} />
      <input type="hidden" name="gbraid" value={utm.gbraid} />
      <input type="hidden" name="wbraid" value={utm.wbraid} />
      <input type="hidden" name="page" value={utm.page} />

      <button type="submit" className="demo-form__submit" disabled={pending}>
        {pending ? 'Sending…' : (submitLabel ?? 'Request a demo')}
      </button>

      {state.message && !state.ok && (
        <p className="demo-form__error" role="alert" aria-live="polite">
          {state.message}
        </p>
      )}
      <p className="demo-form__note">
        We&rsquo;ll only use this to reply about Zavorik AI. No newsletter, no sharing.
      </p>
    </form>
  )
}
