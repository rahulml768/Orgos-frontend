import type { RoutineCadence } from '@/lib/api/routines.api'

export interface RoutineIdea {
  name: string
  brief: string
  cadence: RoutineCadence
  weekday?: number          // 0 = Monday
  monthDay?: number
  runAt: string
  team: string              // picked only when the workspace has a department of this name
}

// Starting points for a new routine; every field stays editable after one is picked.
export const ROUTINE_IDEAS: RoutineIdea[] = [
  {
    name: 'Weekly LinkedIn post', cadence: 'weekly', weekday: 0, runAt: '09:00', team: 'Marketing',
    brief: "Write one LinkedIn post on what we shipped or learned this week. Lead with the change a customer will notice, add one image in our site's look, and use no figures we can't point to.",
  },
  {
    name: 'Monthly competitor report', cadence: 'monthly', monthDay: 1, runAt: '10:00', team: 'Marketing',
    brief: 'Check what our closest competitors changed this month - pricing, messaging, new features - and write a short report on what it means for us and what we should do next.',
  },
  {
    name: 'Daily lead summary', cadence: 'daily', runAt: '08:30', team: 'Sales',
    brief: 'List the leads that came in since yesterday, rank them, and say who to contact first and why.',
  },
  {
    name: 'Weekly SEO check', cadence: 'weekly', weekday: 3, runAt: '11:00', team: 'Marketing',
    brief: 'Check how our pages rank for our main keywords, note what moved since last week, and suggest the one page change most worth making.',
  },
  {
    name: 'Friday newsletter', cadence: 'weekly', weekday: 4, runAt: '17:00', team: 'Marketing',
    brief: 'Write a short email to customers: what shipped this week and one tip for getting more out of it. Keep it under 200 words.',
  },
]
