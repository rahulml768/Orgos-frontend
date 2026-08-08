// Shared, non-client data so both the server page (for FAQ JSON-LD) and the client
// component can import it. Data exports must NOT live in a 'use client' module - the
// server would receive a client-reference proxy, not the array.
//
// These used to live on the pricing page and were mostly about billing. The pricing page
// is gone, and billing was never what a first-time visitor was stuck on anyway: they had
// just read "AI employees" and wanted to know what that actually is, what it will do
// without asking, and whether it can be trusted with real numbers. So the questions are
// the ones people actually arrive with, answered plainly - including the ones whose
// honest answer is "not yet".

export const FAQS = [
  {
    q: 'What is this, exactly?',
    a: "Software that staffs your company with AI employees. You hire a department, connect your tools, and its specialists do the work - writing content, running SEO audits, screening candidates, sending you a weekly report. It is not a chatbot you prompt, and it is not a workflow builder you wire up. You describe an outcome and named specialists deliver it.",
  },
  {
    q: 'Which departments actually work today?',
    a: 'Marketing and HR & People are live. Marketing writes content, runs SEO audits, pulls Analytics and Search Console, and reports weekly. HR & People sources candidates, screens them, and runs interviews end to end. Sales, Customer Support and Finance are built but not shipped yet - they are marked "coming soon" wherever they appear, and you will not be charged or asked to plan around them.',
  },
  {
    q: 'What does it do without asking me?',
    a: "It reviews the company each morning on its own, acts on what is safe, and drafts what is not. Anything with real consequences - sending a campaign, publishing, spending, anything a customer would see - stops and waits for you. You set where that line sits; nothing crosses it silently.",
  },
  {
    q: 'Can it invent numbers?',
    a: 'It is built specifically not to. When a figure is not in a connected tool or in your own records, it says so rather than filling the gap - a report will tell you what it assumed and ask you to correct it. This is the one behaviour with a hard rule behind it rather than a preference, because a plausible invented number is worse than a missing one.',
  },
  {
    q: 'What does it connect to?',
    a: 'Slack, WhatsApp, Gmail, Google Calendar, Analytics, Search Console and Sheets, LinkedIn, Google Ads and Meta Ads, HubSpot, Salesforce, Pipedrive and Zoho CRM, Mailchimp, WordPress, Instagram, TikTok and X. One-click OAuth - your AI employees use them the way your people do, with the access you grant.',
  },
  {
    q: 'Do I have to be in the app?',
    a: 'No. Ask from WhatsApp and the report comes back to your phone as a file you can open. Work lands in your Slack channel with approve and reject buttons. The weekly review arrives by email with the roster attached. Same memory, same team, same approvals, wherever you asked from.',
  },
  {
    q: 'Does it replace my team?',
    a: 'No, and the product is built the other way round. Your people set strategy, sign off on decisions and handle the judgment calls; the AI carries the volume underneath. Work is assigned by what the job needs, not by whether the assignee is a person - a teammate and a specialist sit in the same thread.',
  },
  {
    q: 'What does it cost?',
    a: "We haven't set our plans yet, and we would rather say that than publish a number we might change. Everything is free while you are in early access - no card, nothing to cancel - and you will hear from us before that changes.",
  },
  {
    q: 'Does my data train your models?',
    a: 'Never. Your data stays in your workspace and is never used to train anything. You can export it at any time.',
  },
] as const
