import Image from 'next/image'
import { avatarUrl } from './agentRoster'

/**
 * A plan in the exact shape a director produces (agents/marketing/director.py decompose:
 * sub_tasks with role + depends_on, "shared" decisions, "gaps"), plus the workflow
 * planner's approval gate before anything is published. Illustrative content, labelled.
 */
const PLAN = {
  director: 'taylor',
  directorName: 'Taylor, Marketing Director',
  title: 'Grow organic sign-ups',
  brief: 'Grow our organic sign-ups this quarter.',
  shared: ['Audience: founders of 10-50 person teams', 'Main keyword: “AI employees”', 'Tone: plain, no hype'],
  tasks: [
    { task: 'Keyword and competitor research', owner: 'morgan', ownerName: 'Morgan', after: '', gate: false },
    { task: 'SEO audit of the current site', owner: 'reese', ownerName: 'Reese', after: '', gate: false },
    { task: 'Write 6 articles on the top keywords', owner: 'blake', ownerName: 'Blake', after: 'Morgan', gate: false },
    { task: 'Design article visuals', owner: 'jordan', ownerName: 'Jordan', after: 'Blake', gate: false },
    { task: 'Publish articles and site fixes', owner: 'blake', ownerName: 'Blake', after: 'Reese', gate: true },
  ],
  gap: 'Backlink outreach - no PR specialist on the team yet.',
}

export function PlanCard() {
  return (
    <div className="zx-plan-doc" aria-label="Example plan written by the Marketing Director">
      <div className="zx-plan-doc-head">
        <div className="zx-plan-route">
          <Image src={avatarUrl('alex')} alt="" width={36} height={36} />
          <Image src={avatarUrl(PLAN.director)} alt="" width={36} height={36} />
        </div>
        <div><strong>{PLAN.title}</strong><span>Routed by Alex to {PLAN.directorName} · Example</span></div>
      </div>
      <p className="zx-plan-brief">“{PLAN.brief}”</p>
      <div className="zx-plan-shared">
        <span>Shared by every task</span>
        <ul>{PLAN.shared.map((d) => <li key={d}>{d}</li>)}</ul>
      </div>
      <ol className="zx-plan-tasks">
        {PLAN.tasks.map((t, i) => (
          <li key={t.task}>
            <span className="zx-plan-n">{i + 1}</span>
            <Image src={avatarUrl(t.owner)} alt="" width={26} height={26} />
            <div>
              <strong>{t.task}</strong>
              <span>{t.ownerName}</span>
            </div>
            <em className={t.gate ? 'is-gate' : undefined}>{t.gate ? 'Your approval' : t.after ? `After ${t.after}` : 'Starts now'}</em>
          </li>
        ))}
      </ol>
      <p className="zx-plan-assume"><b>Flagged gap:</b> {PLAN.gap}</p>
    </div>
  )
}
