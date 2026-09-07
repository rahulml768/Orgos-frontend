'use client'

export function userInitials(firstName?: string | null, lastName?: string | null, email?: string | null): string {
  const a = (firstName?.[0] ?? '').toUpperCase()
  const b = (lastName?.[0] ?? '').toUpperCase()
  if (a || b) return `${a}${b}` || a
  return (email?.[0] ?? 'U').toUpperCase()
}

export function UserAvatar({
  src,
  initials,
  size = 36,
  className = '',
}: {
  src?: string | null
  initials: string
  size?: number
  className?: string
}) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#3f4554] text-white ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.34)) }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- profile photo, may be a data URL
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="font-semibold leading-none">{initials}</span>
      )}
    </span>
  )
}
