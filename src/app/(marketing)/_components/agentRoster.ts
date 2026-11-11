/**
 * The marketing roster, as it actually exists in the product.
 *
 * Every capability listed here maps to a real tool the agent has. That constraint is
 * deliberate: a roster page that promises work the agent cannot do is the fastest way
 * to lose someone in the first week.
 */

import { AVATAR_VERSION } from '@/lib/avatarVersion'

export function avatarUrl(slug: string): string {
  return `/agents/${slug}.webp?v=${AVATAR_VERSION}`
}

export type Agent = {
  /** Image filename and React key. Non-marketing seats are department-prefixed,
   *  because the same first name appears on more than one team. */
  slug: string
  name: string
  role: string
  dept?: 'Marketing' | 'Sales' | 'HR & People'
  /** One line on what they own - the reason this seat exists. */
  owns: string
  /** Real capabilities, phrased as the work rather than the tool name. */
  does: string[]
  /** Accent drawn from the portrait's backdrop so card and image agree. */
  accent: string
  lead?: boolean
}

/**
 * Alex - the one you actually talk to.
 *
 * Not in any department roster, and deliberately so: Alex sits above all three and
 * hands work down into them. Listing them as a fourteenth marketing seat would hide
 * the single most important thing about how Agentra works - you brief one person, and
 * the company moves.
 */
export const ALEX = {
  slug: 'alex',
  name: 'Alex',
  role: 'Chief of Staff',
  accent: '#8B5CF6',
  owns: 'The only one you have to talk to. Everyone else works for Alex.',
  tagline:
    'You say what you want. Alex decides who does it, watches it get done, and comes back when something needs you.',
  does: [
    {
      title: 'Routes the work',
      body: 'You describe an outcome, not a task list. Alex picks the department and the specialist, briefs them properly, and hands back the finished work - not a plan to do it.',
    },
    {
      title: 'Remembers, and connects',
      body: 'Decisions, why they were made, what changed since. Alex keeps a map of your people, tools and customers, so context survives between sessions instead of being re-explained.',
    },
    {
      title: 'Works while you sleep',
      body: 'A daily review that acts on what is safe and tells you after, and flags what is not. Nothing that spends money or emails a customer happens without you.',
    },
    {
      title: 'Says when it does not know',
      body: 'If a number was never measured, Alex says so and names what to connect - rather than producing a confident figure you might budget against.',
    },
  ],
} as const

/**
 * Marketing: twelve people, one per job. Taylor plans; everyone else owns a whole job end to
 * end. (Decks, ad platforms, landing pages and the voice guide are skills of the person who
 * owns that job - see the backend's modules.ABSORBED - not people of their own.)
 */
export const ROSTER: Agent[] = [
  {
    slug: 'taylor', name: 'Taylor', role: 'Marketing Director', lead: true,
    accent: '#C9B8E8',
    owns: 'Runs the department - decides what gets worked on and who does it.',
    does: [
      'Turns a goal into assigned work across the team',
      'Writes the strategy every agent works from',
      'Keeps every campaign tied to a measurable objective',
    ],
  },
  {
    slug: 'sterling', name: 'Sterling', role: 'Brand Strategist',
    accent: '#CBB8E8',
    owns: 'Decides what the company stands for and how it sounds.',
    does: [
      'Defines your category, positioning and messaging pillars',
      'Writes the voice guide the whole team writes in',
      'Checks copy against the brand before it ships',
    ],
  },
  {
    slug: 'morgan', name: 'Morgan', role: 'Research Analyst',
    accent: '#D6CFC2',
    owns: 'Brings evidence - and refuses to invent it.',
    does: [
      'Competitor dossiers and market research briefs',
      'Fact-checks a claim before anyone publishes it',
      'Finds target companies and the people to contact there',
    ],
  },
  {
    slug: 'noa', name: 'Noa', role: 'Marketing Analyst',
    accent: '#BFDCC9',
    owns: 'Says what actually worked - and what cannot be measured yet.',
    does: [
      'Reads Google Analytics and Search Console for you',
      'Traces leads back to the post, ad or campaign that produced them',
      'Names the gaps in measurement instead of filling them with guesses',
    ],
  },
  {
    slug: 'blake', name: 'Blake', role: 'Writer',
    accent: '#C7E3C0',
    owns: 'Writes the words - articles, blogs and copy - and gets them live.',
    does: [
      'Long-form articles, blog posts and case studies',
      'Ad copy, email sequences, headlines and calls to action',
      'Writes in the company voice, not generic AI prose',
    ],
  },
  {
    slug: 'jordan', name: 'Jordan', role: 'Designer',
    accent: '#D9C3EC',
    owns: 'Makes the visuals - real image files and finished slide decks.',
    does: [
      'Ad creatives, blog headers and social images, sized per platform',
      'Slide decks as a PDF and an editable PowerPoint',
      'Variations built for A/B testing when there is traffic to test with',
    ],
  },
  {
    slug: 'reese', name: 'Reese', role: 'SEO Specialist',
    accent: '#F3D9A4',
    owns: 'Owns organic search - from technical fixes to what to write next.',
    does: [
      'Technical and on-page audits with the fixes listed',
      'Keyword research with intent and difficulty, not vanity volume',
      'The brief each article is written from, and the rankings after',
    ],
  },
  {
    slug: 'gia', name: 'Gia', role: 'GEO Specialist',
    accent: '#D5C8F0',
    owns: 'Gets the company named when people ask ChatGPT, Perplexity or Gemini.',
    does: [
      'Asks the AI engines directly whether they cite you',
      'Checks their crawlers can reach and read the site',
      'Lists what the site needs to be the answer engines quote',
    ],
  },
  {
    slug: 'quinn', name: 'Quinn', role: 'Social Media Manager',
    accent: '#F6C8A0',
    owns: 'Runs your LinkedIn and X - the posts, the calendar and the replies.',
    does: [
      'Writes each post in the format its channel reads best',
      'Builds and holds the posting calendar',
      'Schedules live posts - always behind your approval',
    ],
  },
  {
    slug: 'riley', name: 'Riley', role: 'Reddit and Community',
    accent: '#F4C2B0',
    owns: 'Finds the threads where the company can honestly help.',
    does: [
      'Watches the subreddits your buyers ask questions in',
      'Drafts a useful reply - you post it, never a bot',
      'Skips threads where a reply would read as an ad',
    ],
  },
  {
    slug: 'parker', name: 'Parker', role: 'Ads and Growth',
    accent: '#B8D4E8',
    owns: 'Owns paid growth - Google and Meta ads, and the landing pages they send to.',
    does: [
      'Plans campaigns and splits budget with the reasoning attached',
      'Builds the ads on Google and Meta - nothing spends without your yes',
      'Writes and publishes the landing pages that capture leads',
    ],
  },
  {
    slug: 'elliot', name: 'Elliot', role: 'Email and Customers',
    accent: '#BCD9D6',
    owns: 'Runs email - and looks after the customers you already have.',
    does: [
      'Welcome, nurture and win-back flows',
      'Segments the list instead of blasting everyone',
      'Renewal and expansion emails for existing customers',
    ],
  },
]

export const SALES_ROSTER: Agent[] = [
  {
    slug: 'sales-dana', name: 'Dana', role: 'Sales Director', dept: 'Sales', lead: true,
    accent: '#F0B9A8',
    owns: 'Runs the sales floor - territory, targets and who chases what.',
    does: [
      'Sets the pipeline strategy and splits the target across the team',
      'Reviews forecast against what is actually in the pipeline',
      'Steps in on the deals that decide the quarter',
    ],
  },
  {
    slug: 'sales-jordan', name: 'Jordan', role: 'Sales Development Rep', dept: 'Sales',
    accent: '#F8CBA6',
    owns: 'Finds who to talk to before anyone talks to them.',
    does: [
      'Builds the ideal-customer profile from real evidence',
      'Prospects target companies and researches each one',
      'Qualifies leads so the team works the ones worth working',
    ],
  },
  {
    slug: 'sales-casey', name: 'Casey', role: 'Outreach Specialist', dept: 'Sales',
    accent: '#E9C7A0',
    owns: 'Writes outreach that gets replies, not opens.',
    does: [
      'Cold email sequences and LinkedIn outreach, personalised to the person',
      'Follow-up cadences with a stated point at which to stop',
      'Sends only through a platform built for it - never the founder’s own inbox',
    ],
  },
  {
    slug: 'sales-morgan', name: 'Morgan', role: 'Account Executive', dept: 'Sales',
    accent: '#EFC9B4',
    owns: 'Carries a deal from first call to signature.',
    does: [
      'Discovery frameworks and call preparation',
      'Proposals and pricing structures',
      'Objection handling grounded in what this buyer actually said',
    ],
  },
  {
    slug: 'sales-sam', name: 'Sam', role: 'Sales Analyst', dept: 'Sales',
    accent: '#E3C4A8',
    owns: 'Tells you whether the pipeline is real.',
    does: [
      'Pipeline health and stage-conversion analysis',
      'Win/loss patterns across closed deals',
      'Forecasts built from the pipeline, not from hope',
    ],
  },
]

export const HR_ROSTER: Agent[] = [
  {
    slug: 'hr-harper', name: 'Harper', role: 'HR Director', dept: 'HR & People', lead: true,
    accent: '#D8CBEA',
    owns: 'Owns how it feels to work here.',
    does: [
      'Hiring plans tied to what the company is actually trying to do',
      'Policy, culture and the awkward conversations',
      'Refuses roles that cannot lawfully or ethically be hired for',
    ],
  },
  {
    slug: 'hr-quinn', name: 'Quinn', role: 'Talent Acquisition', dept: 'HR & People',
    accent: '#CBD9EF',
    owns: 'Fills the seat - and owns the hiring pipeline end to end.',
    does: [
      'Writes role briefs and job posts that describe the real job',
      'Sources candidates and runs the pipeline stages',
      'Keeps every candidate moving instead of going quiet',
    ],
  },
  {
    slug: 'hr-noa', name: 'Noa', role: 'Screening Specialist', dept: 'HR & People',
    accent: '#D4E0E8',
    owns: 'Reads every application properly, not just the top of the pile.',
    does: [
      'Screens CVs against the actual requirements',
      'Flags what is missing rather than guessing at it',
      'Shortlists with the reasoning attached',
    ],
  },
  {
    slug: 'hr-reese', name: 'Reese', role: 'Interview Specialist', dept: 'HR & People',
    accent: '#E0D6C4',
    owns: 'Makes interviews test the job, not the interviewer’s mood.',
    does: [
      'Structured interview guides per role',
      'Scorecards so candidates are compared on the same things',
      'Debrief summaries a hiring manager can act on',
    ],
  },
  {
    slug: 'hr-skylar', name: 'Skylar', role: 'Onboarding Specialist', dept: 'HR & People',
    accent: '#E6D2DE',
    owns: 'The first two weeks, which decide the next two years.',
    does: [
      'Onboarding plans per role with week-one goals',
      'Access, tools and introductions organised before day one',
      'Check-ins at the points where new joiners usually drift',
    ],
  },
  {
    slug: 'hr-devin', name: 'Devin', role: 'People Ops', dept: 'HR & People',
    accent: '#D2DCCF',
    owns: 'The machinery - so nobody chases a form for a week.',
    does: [
      'Leave, records and the recurring people admin',
      'Engagement pulses and what the answers actually mean',
      'Keeps process documented instead of living in someone’s head',
    ],
  },
]

/**
 * Every seat, for pages that show the whole company rather than one department.
 *
 * `live` is THE place a department's availability is decided. It used to be spelled out
 * by hand on each page - the roster filter, the departments page, the homepage pills -
 * and they drifted apart. Flip it here and every page follows.
 */
export const ALL_ROSTERS: { dept: string; agents: Agent[]; live: boolean }[] = [
  { dept: 'Marketing', agents: ROSTER, live: true },
  { dept: 'Sales', agents: SALES_ROSTER, live: true },
  { dept: 'HR & People', agents: HR_ROSTER, live: false },
]

/** Departments announced but with no roster yet. */
export const PLANNED_DEPTS = ['Customer Support', 'Finance'] as const

export const LIVE_DEPTS = ALL_ROSTERS.filter((r) => r.live).map((r) => r.dept)
