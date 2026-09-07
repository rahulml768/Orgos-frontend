import type { ReactNode } from 'react'

type PageHeaderProps = {
  icon?: ReactNode
  title: string
  subtitle?: string
  actions?: ReactNode
  border?: boolean
}

export function PageHeader({ icon, title, subtitle, actions, border = true }: PageHeaderProps) {
  return (
    <div
      className={`bg-[var(--orgos-canvas)] px-4 py-5 sm:px-6 sm:py-6 ${border ? 'border-b border-[var(--orgos-border)]' : ''}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] text-[var(--orgos-text-secondary)]">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-heading text-[28px] font-normal leading-[1.1] tracking-[-0.03em] text-[var(--orgos-text)] sm:text-[32px]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-[14px] font-normal leading-snug text-[var(--orgos-text-secondary)]">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}
