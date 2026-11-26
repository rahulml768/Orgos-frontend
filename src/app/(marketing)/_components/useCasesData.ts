// Concrete jobs the team does, each one a real tool in the product; `tools` must be names from INTEGRATIONS.

// The /use-cases page and every link to it; off hides the page (404) without deleting it.
export const USE_CASES_PAGE_LIVE = false

export type UseCaseTeam = 'Alex' | 'Marketing' | 'Sales' | 'Hiring'

export type UseCase = {
  title: string
  body: string
  /** Avatar slug from agentRoster. */
  who: string
  name: string
  role: string
  team: UseCaseTeam
  tools: string[]
  /** Shown on the home page as well as the full list. */
  home?: boolean
}

export const USE_CASE_TEAMS: UseCaseTeam[] = ['Alex', 'Marketing', 'Sales', 'Hiring']

export const USE_CASES: UseCase[] = [
  // Alex
  {
    title: 'Messages you first every morning',
    body: 'The three things that need you today and what the teams finished overnight, before you ask.',
    who: 'alex', name: 'Alex', role: 'Chief of Staff', team: 'Alex',
    tools: ['WhatsApp', 'Slack', 'Gmail'], home: true,
  },
  {
    title: 'Approvals from your phone',
    body: 'Every post, email and spend waits for you. Approve, reject or edit it from one message.',
    who: 'alex', name: 'Alex', role: 'Chief of Staff', team: 'Alex',
    tools: ['WhatsApp', 'Slack'],
  },
  {
    title: 'Your week, every Friday',
    body: 'What each department finished, what slipped and what comes next, in Friday morning’s email.',
    who: 'alex', name: 'Alex', role: 'Chief of Staff', team: 'Alex',
    tools: ['Gmail'],
  },
  {
    title: 'Briefs you before a call',
    body: 'For a meeting on your calendar: who you are meeting and what to raise.',
    who: 'alex', name: 'Alex', role: 'Chief of Staff', team: 'Alex',
    tools: ['Google Calendar'],
  },
  {
    title: 'Drafts replies to your inbox',
    body: 'When a lead or customer writes in, a reply in your voice waits for you to send.',
    who: 'alex', name: 'Alex', role: 'Chief of Staff', team: 'Alex',
    tools: ['Gmail'],
  },

  // Marketing
  {
    title: 'A week of posts from one message',
    body: 'Say what is happening. The week’s LinkedIn and X posts come back in one card you approve once.',
    who: 'quinn', name: 'Quinn', role: 'Social Media Manager', team: 'Marketing',
    tools: ['LinkedIn', 'X'], home: true,
  },
  {
    title: 'Graphics in your own brand',
    body: 'Post images built from your website’s look and your real logo, with every word checked.',
    who: 'jordan', name: 'Jordan', role: 'Designer', team: 'Marketing',
    tools: [], home: true,
  },
  {
    title: 'Blog posts in your voice',
    body: 'Articles written from your own facts and your voice guide, ready for you to publish.',
    who: 'blake', name: 'Blake', role: 'Writer', team: 'Marketing',
    tools: [],
  },
  {
    title: 'Finds what holds your site back on Google',
    body: 'A site audit with the fixes in order, read against your own search data.',
    who: 'reese', name: 'Reese', role: 'SEO Specialist', team: 'Marketing',
    tools: ['Search Console'], home: true,
  },
  {
    title: 'Gets you into AI answers',
    body: 'Checks whether AI assistants mention you when buyers ask, and what to change so they do.',
    who: 'gia', name: 'Gia', role: 'GEO Specialist', team: 'Marketing',
    tools: [],
  },
  {
    title: 'Answers the Reddit threads about your problem',
    body: 'A helpful reply to a thread where people ask for what you do, drafted for you to post.',
    who: 'riley', name: 'Riley', role: 'Reddit and Community', team: 'Marketing',
    tools: [],
  },
  {
    title: 'Researches your market and rivals',
    body: 'Competitor dossiers, pricing comparisons and market sizing, with the sources used.',
    who: 'morgan', name: 'Morgan', role: 'Research Analyst', team: 'Marketing',
    tools: [],
  },
  {
    title: 'Ad campaigns that wait for your budget',
    body: 'Campaigns built and ready to run. Nothing spends until you approve the budget.',
    who: 'parker', name: 'Parker', role: 'Ads and Growth', team: 'Marketing',
    tools: ['Google Ads', 'Meta Ads'], home: true,
  },
  {
    title: 'Landing pages that capture leads',
    body: 'A page for the campaign with a form, published once you approve it.',
    who: 'parker', name: 'Parker', role: 'Ads and Growth', team: 'Marketing',
    tools: [],
  },
  {
    title: 'Email to your list',
    body: 'Picks the audience, writes the campaign and schedules the send for your approval.',
    who: 'elliot', name: 'Elliot', role: 'Email and Customers', team: 'Marketing',
    tools: [],
  },
  {
    title: 'One voice everywhere',
    body: 'Your positioning and a voice guide that every writer on the team works from.',
    who: 'sterling', name: 'Sterling', role: 'Brand Strategist', team: 'Marketing',
    tools: [],
  },
  {
    title: 'Numbers you can trust',
    body: 'Traffic and conversions from your analytics, and a plain note on anything never measured.',
    who: 'noa', name: 'Noa', role: 'Marketing Analyst', team: 'Marketing',
    tools: ['Google Analytics', 'Search Console'],
  },

  // Sales
  {
    title: 'Builds your lead list',
    body: 'Decides who to sell to, finds the companies and the people, and scores them first.',
    who: 'sales-jordan', name: 'Jordan', role: 'Sales Development Rep', team: 'Sales',
    tools: [],
  },
  {
    title: 'Cold email that follows up',
    body: 'A sequence for each lead, sent from your inbox once you approve, with the follow-ups ready.',
    who: 'sales-casey', name: 'Casey', role: 'Outreach Specialist', team: 'Sales',
    tools: ['Gmail'], home: true,
  },
  {
    title: 'Spots leads that went quiet',
    body: 'Notices the leads nobody followed up and asks you about them before they go cold.',
    who: 'sales-dana', name: 'Dana', role: 'Sales Director', team: 'Sales',
    tools: [],
  },
  {
    title: 'Proposals and call plans',
    body: 'Discovery call plans, demo scripts and proposals for the deals in front of you.',
    who: 'sales-morgan', name: 'Morgan', role: 'Account Executive', team: 'Sales',
    tools: [],
  },

  // Hiring
  {
    title: 'Turns a role into a hiring plan',
    body: 'Scopes the role, its must-haves and the process, and opens the job.',
    who: 'hr-harper', name: 'Harper', role: 'HR Director', team: 'Hiring',
    tools: [],
  },
  {
    title: 'Screens every applicant the same way',
    body: 'Each application checked against your must-haves, with a reason you can read.',
    who: 'hr-noa', name: 'Noa', role: 'Screening Specialist', team: 'Hiring',
    tools: [],
  },
  {
    title: 'Schedules interviews',
    body: 'Finds a time and books the interview, then collects the feedback afterwards.',
    who: 'hr-reese', name: 'Reese', role: 'Interview Specialist', team: 'Hiring',
    tools: ['Google Calendar'],
  },
  {
    title: 'Onboards new hires',
    body: 'A ramp plan and a real first task for each new hire.',
    who: 'hr-skylar', name: 'Skylar', role: 'Onboarding Specialist', team: 'Hiring',
    tools: [],
  },
]
