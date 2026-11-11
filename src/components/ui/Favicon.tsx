'use client'

import { useState } from 'react'
import { Globe } from 'lucide-react'

// Google's favicon service, which serves the icon a site declares for itself.
export const faviconSrc = (domain: string) =>
  `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`

// A site's own icon; the service's 16px stand-in globe counts as none and shows ours instead.
export function Favicon({ domain, size = 16, className = '' }: { domain: string; size?: number; className?: string }) {
  const [state, setState] = useState<'loading' | 'ok' | 'none'>('loading')
  if (!domain || state === 'none') {
    return <Globe size={size} className={`shrink-0 text-[var(--orgos-text-muted)] ${className}`} aria-hidden="true" />
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- any site's icon, from any domain
    <img
      src={faviconSrc(domain)}
      alt=""
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={`shrink-0 rounded-[3px] transition-opacity ${state === 'loading' ? 'opacity-0' : ''} ${className}`}
      onLoad={e => setState(e.currentTarget.naturalWidth > 16 ? 'ok' : 'none')}
      onError={() => setState('none')}
    />
  )
}
