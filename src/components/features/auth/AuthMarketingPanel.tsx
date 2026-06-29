import { OrgOsLogo } from '@/components/ui/OrgOsLogo'

const INTEGRATIONS = ['Slack', 'Gmail', 'HubSpot', 'Stripe', 'LinkedIn', 'Notion']

const FEATURES = [
  'Multi-agent orchestration',
  'Human-in-the-loop control',
  'Enterprise-grade security',
  'Real-time execution',
]

export function AuthMarketingPanel() {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-[#0a0a0a]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 right-0 h-96 w-96 rounded-full bg-white/5 blur-[120px]" />
        <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-white/5 blur-[100px]" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-center px-12 xl:px-16">
        <OrgOsLogo size="md" className="[&_span:last-child]:text-white [&_span:first-child]:text-gray-300" />

        <h2 className="mt-10 text-[38px] font-bold leading-[1.15] text-white">
          Multiple Agents
          <br />
          <span className="text-gray-300">One Command Center</span>
        </h2>

        <p className="mt-4 max-w-[340px] text-[15px] leading-relaxed text-white/50">
          Connect and orchestrate intelligent agents that automate your tasks across every platform.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-2">
          {INTEGRATIONS.map(name => (
            <span
              key={name}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-white/60"
            >
              {name}
            </span>
          ))}
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium text-white/40">
            +10
          </span>
        </div>

        <div className="mt-10 flex flex-wrap gap-2">
          {FEATURES.map(f => (
            <span
              key={f}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-[11px] font-medium text-white/50"
            >
              {f}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
