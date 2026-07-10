// Shared, non-client data so both the server page (for FAQ JSON-LD) and the
// client component can import it. Data exports must NOT live in a 'use client'
// module — the server would receive a client-reference proxy, not the array.
export const FAQS = [
  { q: 'Is this really free to start?', a: "Yes. The Starter plan is free forever, no credit card. One AI employee, one department. Upgrade when you're ready." },
  { q: 'Does my data train your models?', a: 'Never. Your data stays yours and never leaves your workspace.' },
  { q: 'Can I bring my own API key?', a: 'Yes. Connect your own OpenAI, Anthropic, or Gemini key on Growth and Enterprise plans.' },
  { q: 'Can I cancel anytime?', a: 'Yes. No questions asked. Access until end of billing period, data exportable anytime.' },
]
