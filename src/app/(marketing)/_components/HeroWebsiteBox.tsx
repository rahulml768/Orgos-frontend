'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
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

  return (
    <div className="zx-taskbox">
      <form className="zx-taskbox-card zx-sitebox" onSubmit={(e) => { e.preventDefault(); start() }} noValidate>
        <label htmlFor="zx-first-site" className="zx-taskbox-label">Your website</label>
        <div className="zx-sitebox-row">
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
            Add your website <ArrowUpRight size={18} aria-hidden="true" />
          </button>
        </div>
        {error && <p id="zx-first-site-error" className="zx-sitebox-error" role="alert">{error}</p>}
        <div className="zx-taskbox-foot">
          <span>Alex plans it, your team does it, you approve what matters.</span>
        </div>
      </form>
    </div>
  )
}
