/**
 * The marketing roster, as it actually exists in the product.
 *
 * Every capability listed here maps to a real tool the agent has. That constraint is
 * deliberate: a roster page that promises work the agent cannot do is the fastest way
 * to lose someone in the first week.
 */

/**
 * Bump when portraits are re-rendered.
 *
 * The files keep their names, so browsers - and Vercel's immutable asset cache - will
 * happily serve the old picture forever. Anyone who already visited would keep seeing
 * the version we replaced, which is how a fixed image stays broken for the people who
 * saw it broken first.
 */
const AVATAR_VERSION = '5'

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
 * the single most important thing about how Zavorik works - you brief one person, and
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
      body: 'A daily review that acts on what is safe and tells you after, and flags what is not. Nothing that spends money or goes public happens without you.',
    },
    {
      title: 'Says when it does not know',
      body: 'If a number was never measured, Alex says so and names what to connect - rather than producing a confident figure you might budget against.',
    },
  ],
} as const

export const ROSTER: Agent[] = [
  {
    slug: 'taylor', name: 'Taylor', role: 'Marketing Director', lead: true,
    accent: '#C9B8E8',
    owns: 'Runs the department - decides what gets worked on and who does it.',
    does: [
      'Turns a goal into assigned work across the team',
      'Researches the market before committing a plan',
      'Keeps every campaign tied to a measurable objective',
    ],
  },
  {
    slug: 'parker', name: 'Parker', role: 'Campaign & Growth Manager',
    accent: '#B8D4E8',
    owns: 'Owns the funnel, not just the campaign - from spend to signed customer.',
    does: [
      'Plans campaigns and splits budget with the reasoning attached',
      'Sets safety limits that auto-pause a campaign that bleeds cash',
      'Judges spend by cost per customer, not cost per click',
    ],
  },
  {
    slug: 'sage', name: 'Sage', role: 'Demand Generation',
    accent: '#F5C6CB',
    owns: 'Turns visitors into names you can contact.',
    does: [
      'Designs offers worth giving an email address for',
      'Writes and publishes landing pages that capture leads',
      'Scores every lead so sales sees the strongest first',
    ],
  },
  {
    slug: 'noa', name: 'Noa', role: 'Marketing Analyst',
    accent: '#BFDCC9',
    owns: 'Says what actually worked - and what cannot be measured yet.',
    does: [
      'Traces leads back to the post, ad or campaign that produced them',
      'Reports the funnel from real captured leads, not estimates',
      'Names the gaps in measurement instead of filling them with guesses',
    ],
  },
  {
    slug: 'blake', name: 'Blake', role: 'Content Writer',
    accent: '#C7E3C0',
    owns: 'Writes the words - and gets them live.',
    does: [
      'Long-form posts, landing copy, emails and ad copy',
      'Publishes to the site once a human approves',
      'Writes in the company voice, not generic AI prose',
    ],
  },
  {
    slug: 'reese', name: 'Reese', role: 'SEO Specialist',
    accent: '#F3D9A4',
    owns: 'Owns organic search - what to write about and why it will rank.',
    does: [
      'Keyword research with intent and difficulty, not vanity volume',
      'Technical and on-page audits with the fixes listed',
      'Finds the topics competitors rank for and you do not',
    ],
  },
  {
    slug: 'quinn', name: 'Quinn', role: 'Social Media Manager',
    accent: '#F6C8A0',
    owns: 'Runs the publishing calendar across every social channel.',
    does: [
      'Adapts one idea into each platform’s native format',
      'Builds and holds the posting queue',
      'Schedules live posts - always behind human approval',
    ],
  },
  {
    slug: 'jordan', name: 'Jordan', role: 'Creative Designer',
    accent: '#D9C3EC',
    owns: 'Makes the visuals - real image files, not descriptions of images.',
    does: [
      'Ad creatives sized for each platform',
      'Blog headers and social share images',
      'Variations built for A/B testing when there is traffic to test with',
    ],
  },
  {
    slug: 'skylar', name: 'Skylar', role: 'Brand Voice Specialist',
    accent: '#E8CBD8',
    owns: 'Keeps everything sounding like one company.',
    does: [
      'Writes the voice guide the whole team then works from',
      'Reviews copy before it ships and says what is off',
      'Sharpens positioning and messaging frameworks',
    ],
  },
  {
    slug: 'sterling', name: 'Sterling', role: 'Brand Strategist',
    accent: '#CBB8E8',
    owns: 'Decides what the company stands for, so every writer builds on it.',
    does: [
      'Defines the category you own and your sharp positioning',
      'Sets the messaging pillars every piece of content reinforces',
      'Names how you differ from real competitors, and the homepage message',
    ],
  },
  {
    slug: 'elliot', name: 'Elliot', role: 'Email Marketing Manager',
    accent: '#BCD9D6',
    owns: 'Runs email programs - who gets what, and when.',
    does: [
      'Segments the list instead of blasting everyone',
      'Builds automated flows: welcome, nurture, re-engagement',
      'Audits deliverability so the mail actually lands',
    ],
  },
  {
    slug: 'kai', name: 'Kai', role: 'Meta Ads Manager',
    accent: '#A9CBE8',
    owns: 'Paid social on Facebook and Instagram.',
    does: [
      'Campaign structure, audiences and placements',
      'Creative angles built for the feed, not repurposed banners',
      'Scaling proposals - from real numbers or not at all',
    ],
  },
  {
    slug: 'logan', name: 'Logan', role: 'Google Ads Manager',
    accent: '#B4C7D9',
    owns: 'Search, Display and Performance Max.',
    does: [
      'Keyword plans with match types and a negatives list',
      'Responsive search ads: 15 headlines, 4 descriptions',
      'Search-term audits that cut wasted spend',
    ],
  },
  {
    slug: 'morgan', name: 'Morgan', role: 'Research Analyst',
    accent: '#D6CFC2',
    owns: 'Brings evidence - and refuses to invent it.',
    does: [
      'Competitor dossiers and multi-angle research briefs',
      'Fact-checks a claim before anyone publishes it',
      'Finds target companies and the people to contact there',
    ],
  },
  {
    slug: 'avery', name: 'Avery', role: 'Account Manager',
    accent: '#E5CBB7',
    owns: 'Looks after the customers you already have.',
    does: [
      'Account health scoring and churn-risk reads',
      'QBR plans and stakeholder maps',
      'Expansion and renewal campaigns for key accounts',
    ],
  },
]

/**
 * The marketing leads - the director and the four people who each own a channel family
 * (see orgChart.ts). The team page's grid shows these; everyone under them is in the tree.
 */
export const MARKETING_LEADS: Agent[] = [
  ROSTER.find((a) => a.slug === 'taylor')!,
  {
    slug: 'sasha', name: 'Sasha', role: 'Social Lead',
    accent: '#E8C9D8',
    owns: 'Runs every social channel, with a specialist on each one.',
    does: [
      'Plans what goes out on LinkedIn, X, Instagram, Reddit and Facebook',
      'Fits each post to how its channel actually reads',
      'Keeps the channels saying one thing in one voice',
    ],
  },
  {
    slug: 'sienna', name: 'Sienna', role: 'SEO Lead',
    accent: '#C9E8D4',
    owns: 'Owns how the business is found - in search and in AI answers.',
    does: [
      'Fixes the technical problems that keep pages from ranking',
      'Picks the keywords worth winning and the pages that win them',
      'Gets the business cited when people ask AI search',
    ],
  },
  {
    slug: 'cora', name: 'Cora', role: 'Content Lead',
    accent: '#E8DCC9',
    owns: 'Owns everything the business publishes, from blog posts to landing copy.',
    does: [
      'Briefs the writers and designers on each piece',
      'Checks every draft against the brand voice before it ships',
      'Keeps long-form, copy and creative pulling the same way',
    ],
  },
  { ...ROSTER.find((a) => a.slug === 'parker')!, role: 'Paid and Campaigns Lead' },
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
