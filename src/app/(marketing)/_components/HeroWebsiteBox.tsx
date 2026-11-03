'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, Globe } from 'lucide-react'
import { ROUTES } from '@/lib/constants'
import { isSignedInBrowser, normalizeWebsite, saveFirstWebsite } from '@/lib/firstTask'

/**
 * The first thing a visitor gives us: their website.
 *
 * It is what the whole team starts from - the playbook is written from it - so asking for it
 * first is asking for the one input that lets work begin. The address travels through signup
 * and fills the website field in onboarding (lib/firstTask), so it is never typed twice.
 */
export function HeroWebsiteBox() {
  const router = useRouter()
  const [site, setSite] = useState('')
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const start = () => {
    const clean = normalizeWebsite(site)
    if (!clean) {
      setError(site.trim() ? 'That does not look like a website address - try yourcompany.com' : 'Type your website first.')
      input.current?.focus()
      return
    }
    saveFirstWebsite(clean)
    router.push(isSignedInBrowser() ? ROUTES.CHAT : ROUTES.SIGNUP)
  }

  const valid = !!normalizeWebsite(site)

  return (
    <div className="zx-taskbox">
      <form className="zx-sitebox" onSubmit={(e) => { e.preventDefault(); start() }} noValidate>
        <label htmlFor="zx-first-site" className="sr-only">Your website</label>
        <div className={`zx-sitebar${valid ? ' is-valid' : ''}${error ? ' is-error' : ''}`}>
          <span className="zx-sitebar-icon" aria-hidden="true">
            {valid ? <Check size={17} strokeWidth={2.6} /> : <Globe size={17} />}
          </span>
          <input
            id="zx-first-site"
            ref={input}
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="yourcompany.com"
            value={site}
            maxLength={300}
            aria-invalid={!!error}
            aria-describedby={error ? 'zx-first-site-error' : undefined}
            onChange={(e) => { setSite(e.target.value); if (error) setError('') }}
          />
          <button type="submit" className="warm-button">
            Build my team <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
        {error && <p id="zx-first-site-error" className="zx-sitebox-error" role="alert">{error}</p>}
        <ul className="zx-sitebox-proof">
          <li><Check size={13} strokeWidth={2.6} aria-hidden="true" /> Free during early access</li>
          <li><Check size={13} strokeWidth={2.6} aria-hidden="true" /> No card</li>
          <li><Check size={13} strokeWidth={2.6} aria-hidden="true" /> You approve what matters</li>
        </ul>
      </form>
    </div>
  )
}
