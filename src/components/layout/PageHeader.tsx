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
      className={`bg-white px-4 py-3.5 sm:px-6 sm:py-4 ${border ? 'border-b border-[#e6e9ef]' : ''}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          {icon && (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e6e9ef] bg-white text-[#676879]">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold leading-tight tracking-[-0.01em] text-[#323338]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-0.5 text-[13px] font-normal leading-snug text-[#676879]">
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
