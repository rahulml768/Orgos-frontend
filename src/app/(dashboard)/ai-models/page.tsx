'use client'

import { useState, useMemo } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { scrollPage } from '@/components/layout/responsive'
import { PageListToolbar } from '@/components/layout/PageListToolbar'
import { matchSearch } from '@/lib/listSearch'

interface ModelDef {
  id: string
  name: string
  provider: string
  providerColor: string
  description: string
  context: string
  speed: 'Fast' | 'Medium' | 'Slow'
  useCase: string
  active: boolean
  badge?: string
}

const MODELS: ModelDef[] = [
  {
    id: 'claude-sonnet-4-6',
    name: 'Claude Sonnet 4.6',
    provider: 'Anthropic',
    providerColor: 'bg-[#CC785C]',
    description: 'High-intelligence model for complex reasoning and nuanced tasks.',
    context: '200K tokens',
    speed: 'Medium',
    useCase: 'Orchestrator · Departments · Chat',
    active: true,
    badge: 'Default',
  },
  {
    id: 'claude-haiku-4-5',
    name: 'Claude Haiku 4.5',
    provider: 'Anthropic',
    providerColor: 'bg-[#CC785C]',
    description: 'Fastest Claude model, optimized for lightweight tasks and quick responses.',
    context: '200K tokens',
    speed: 'Fast',
    useCase: 'Quick replies · Summarization',
    active: false,
  },
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    provider: 'OpenAI',
    providerColor: 'bg-[#10A37F]',
    description: 'Multimodal flagship model with vision and advanced reasoning.',
    context: '128K tokens',
    speed: 'Medium',
    useCase: 'Image analysis · Code generation',
    active: false,
    badge: 'Available',
  },
  {
    id: 'gemini-1-5-pro',
    name: 'Gemini 1.5 Pro',
    provider: 'Google',
    providerColor: 'bg-[#4285F4]',
    description: 'Long-context multimodal model from Google DeepMind.',
    context: '1M tokens',
    speed: 'Slow',
    useCase: 'Long documents · Research',
    active: false,
    badge: 'Available',
  },
]

const SPEED_COLOR: Record<string, string> = {
  Fast: 'bg-[#F0FDF4] text-[#16A34A]',
  Medium: 'bg-[#EFF6FF] text-[#2563EB]',
  Slow: 'bg-[#FFFBEB] text-[#D97706]',
}

export default function AiModelsPage() {
  const [models, setModels] = useState(MODELS)
  const [activeModel, setActiveModel] = useState(MODELS[0])
  const [search, setSearch] = useState('')
  const [providerFilter, setProviderFilter] = useState('all')

  const providerOptions = useMemo(() => {
    const providers = [...new Set(models.map(m => m.provider))].sort()
    return [
      { value: 'all', label: 'All providers' },
      ...providers.map(p => ({ value: p, label: p })),
    ]
  }, [models])

  const filteredModels = useMemo(() => {
    return models.filter(m => {
      if (providerFilter !== 'all' && m.provider !== providerFilter) return false
      return matchSearch(search, m.name, m.provider, m.description, m.useCase)
    })
  }, [models, search, providerFilter])

  const toggleActive = (id: string) => {
    setModels(prev => prev.map(m => ({ ...m, active: m.id === id })))
    const found = models.find(m => m.id === id)
    if (found) setActiveModel(found)
  }

  return (
    <div className={scrollPage}>
      <div className="mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-[22px] font-extrabold tracking-[-0.4px] text-[#0D0D0D]">AI Models</h1>
          <p className="mt-1 text-[13px] text-[#72727E]">Choose which AI models power your Zavorik AI employees</p>
        </div>

        {/* Active model banner */}
        <div className="mb-6 flex items-center gap-4 rounded-[14px] border border-[#E8E8EC] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,.04)]">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-[11px] font-extrabold text-white ${activeModel.providerColor}`}>
            {activeModel.provider[0]}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-[#0D0D0D]">{activeModel.name}</p>
            <p className="text-[11.5px] text-[#72727E]">{activeModel.provider} · {activeModel.context} · {activeModel.useCase}</p>
          </div>
          <span className="shrink-0 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[10px] font-bold text-[#16A34A]">
            Active
          </span>
        </div>

        <PageListToolbar
          className="mb-4"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search models…"
          filterValue={providerFilter}
          onFilterChange={setProviderFilter}
          filterOptions={providerOptions}
          filterAriaLabel="Filter by provider"
        />

        {/* Model list */}
        <div className="space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#9CA3AF]">Available models</p>
          {filteredModels.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[#E8E8EC] bg-white py-12 text-center text-[13px] text-[#9CA3AF]">
              No models match your search.
            </div>
          ) : filteredModels.map(model => (
            <div
              key={model.id}
              className={`rounded-[14px] border bg-white p-5 transition ${
                model.active
                  ? 'border-[#0D0D0D] shadow-[0_0_0_1px_#0D0D0D]'
                  : 'border-[#E8E8EC] shadow-[0_1px_3px_rgba(0,0,0,.04)] hover:border-[#D0D0D4]'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-[12px] font-extrabold text-white ${model.providerColor}`}>
                  {model.provider[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <p className="text-[14px] font-bold text-[#0D0D0D]">{model.name}</p>
                    {model.badge && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        model.badge === 'Default'
                          ? 'bg-[#0D0D0D] text-white'
                          : 'bg-[#F4F4F5] text-[#72727E]'
                      }`}>
                        {model.badge}
                      </span>
                    )}
                  </div>
                  <p className="mb-3 text-[12.5px] text-[#72727E]">{model.description}</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-[6px] border border-[#E8E8EC] px-2 py-0.5 text-[11px] font-medium text-[#72727E]">
                      {model.context}
                    </span>
                    <span className={`rounded-[6px] px-2 py-0.5 text-[11px] font-semibold ${SPEED_COLOR[model.speed]}`}>
                      {model.speed}
                    </span>
                    <span className="rounded-[6px] border border-[#E8E8EC] px-2 py-0.5 text-[11px] font-medium text-[#72727E]">
                      {model.provider}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleActive(model.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-[9px] px-3 py-2 text-[12px] font-semibold transition ${
                    model.active
                      ? 'bg-[#0D0D0D] text-white'
                      : 'border border-[#E8E8EC] text-[#0D0D0D] hover:bg-[#F4F4F5]'
                  }`}
                >
                  {model.active ? <><Check size={12} /> Active</> : 'Use this'}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* API Keys section */}
        <div className="mt-8">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.6px] text-[#9CA3AF]">API Configuration</p>
          <div className="rounded-[14px] border border-[#E8E8EC] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,.04)]">
            <div className="space-y-4">
              {[
                { label: 'Anthropic API Key', hint: 'sk-ant-••••••••••••••••' },
                { label: 'OpenAI API Key', hint: 'sk-••••••••••••••••' },
              ].map(({ label, hint }) => (
                <div key={label}>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.4px] text-[#3F3F46]">{label}</p>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      placeholder={hint}
                      className="h-9 flex-1 rounded-[9px] border border-[#E8E8EC] px-3 text-[13px] text-[#0D0D0D] outline-none transition focus:border-[#0D0D0D] focus:shadow-[0_0_0_3px_rgba(13,13,13,.07)]"
                    />
                    <button
                      type="button"
                      className="rounded-[9px] border border-[#E8E8EC] px-3 py-1.5 text-[12px] font-semibold text-[#0D0D0D] transition hover:bg-[#F4F4F5]"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
