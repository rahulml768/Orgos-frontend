// Shared by the visible FAQ and server-rendered FAQ structured data. Data exports must NOT
// live in a 'use client' module - the server would receive a client-reference proxy.
//
// The questions people actually arrive with, answered plainly - including the ones whose
// honest answer is "not yet". Integrations and channels have their own sections on the
// homepage, so they are not repeated here.

export const FAQS = [
  {
    q: 'What is this, exactly?',
    a: 'Software that staffs your company with a working team. You hire a department, connect your tools, and its specialists do the work - writing content, running SEO audits, reaching your prospects, sending you a weekly report. Not a chatbot you prompt, and not a workflow builder you wire up.',
  },
  {
    q: 'Which departments actually work today?',
    a: 'Marketing and Sales are live. Marketing writes content, runs SEO audits, pulls Analytics and Search Console, and reports weekly. Sales finds prospects, runs outreach and keeps your pipeline moving. HR & People is next, then Support and Finance - each is marked "coming soon" wherever it appears.',
  },
  {
    q: 'What does it do without asking me?',
    a: 'It reviews the company each morning, acts on what is safe, and drafts what is not. Sending a campaign or an email, spending, and the first post on each social channel stop and wait for you. After that, social posts go out on their own only if they pass review, and you can switch that off in Settings.',
  },
  {
    q: 'Can it invent numbers?',
    a: 'It is built specifically not to. When a figure is not in a connected tool or your own records, it says so rather than filling the gap - and a report tells you what it assumed so you can correct it.',
  },
  {
    q: 'Does it replace my team?',
    a: 'No. Your people set strategy, sign off on decisions and handle the judgment calls; the specialists carry the volume underneath. A teammate and a specialist sit in the same thread.',
  },
  {
    q: 'What does it cost?',
    a: "We haven't set our plans yet, and we would rather say that than publish a number we might change. Everything is free during early access - no card, nothing to cancel - and you will hear from us before that changes.",
  },
  {
    q: 'Does my data train your models?',
    a: 'Never. Your data stays in your workspace and is never used to train anything. You can export it at any time.',
  },
] as const
