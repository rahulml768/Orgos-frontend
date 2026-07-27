import { Brain, Headphones } from 'lucide-react'

export function AuthLeftPanel() {
  return (
    <div className="relative hidden lg:flex flex-col w-[480px] min-h-screen bg-[#0a0a0a] overflow-hidden">

      {/* Glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/3 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gray-800/20 blur-[100px]" />
      </div>

      {/* Logo */}
      <div className="relative z-10 flex items-center gap-2.5 p-8">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900">
          <Brain size={16} className="text-white" />
        </div>
        <span className="text-[15px] font-semibold text-white">Zavorik AI</span>
      </div>

      {/* Headline */}
      <div className="relative z-10 flex flex-1 flex-col justify-center px-10">
        <h2 className="text-3xl font-bold leading-tight text-white">
          Run your entire<br />organization with AI
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-white/50">
          Hire departments. Connect tools.<br />Achieve more.
        </p>
      </div>

      {/* Dept preview cards */}
      <div className="relative z-10 flex gap-3 p-8">
        <DeptCard
          icon={<Brain size={14} className="text-gray-400" />}
          name="Marketing"
          color="bg-gray-500/20"
        />
        <DeptCard
          icon={<Headphones size={14} className="text-blue-300" />}
          name="Support"
          color="bg-blue-500/20"
        />
      </div>
    </div>
  )
}

function DeptCard({ icon, name, color }: { icon: React.ReactNode; name: string; color: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 backdrop-blur-sm">
      <div className={`flex h-6 w-6 items-center justify-center rounded-md ${color}`}>
        {icon}
      </div>
      <span className="text-xs font-medium text-white/70">{name}</span>
    </div>
  )
}
