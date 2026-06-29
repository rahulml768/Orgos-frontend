'use client'

import { useState } from 'react'

export interface ConnectorIconProps {
  iconSlug: string
  brandColor: string
  brandLabel?: string
  size?: 'md' | 'lg'
  className?: string
}

export function ConnectorIcon({
  iconSlug,
  brandColor,
  brandLabel,
  size = 'md',
  className = '',
}: ConnectorIconProps) {
  const [failed, setFailed] = useState(false)
  const dim = size === 'lg' ? 'h-12 w-12' : 'h-9 w-9'
  const textSize = size === 'lg' ? 'text-sm' : 'text-[11px]'
  const color = brandColor.replace('#', '')

  if (!failed && iconSlug) {
    return (
      <img
        src={`https://cdn.simpleicons.org/${iconSlug}/${color}`}
        alt=""
        className={`${dim} shrink-0 rounded-xl bg-white object-contain p-1.5 ring-1 ring-gray-100 ${className}`}
        onError={() => setFailed(true)}
      />
    )
  }

  return (
    <div
      className={`flex ${dim} shrink-0 items-center justify-center rounded-xl font-bold text-white ${textSize} ${className}`}
      style={{ backgroundColor: brandColor }}
    >
      {brandLabel?.slice(0, 2) ?? iconSlug.slice(0, 2).toUpperCase()}
    </div>
  )
}
