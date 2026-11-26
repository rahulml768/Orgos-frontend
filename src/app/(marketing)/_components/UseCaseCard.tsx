import Image from 'next/image'
import { avatarUrl } from './agentRoster'
import { INTEGRATIONS } from './integrationsData'
import type { UseCase } from './useCasesData'

const MARKS = new Map(INTEGRATIONS.map((i) => [i.name, i.mark]))

// One job: who does it, what comes back, and the tools it runs through.
export function UseCaseCard({ job }: { job: UseCase }) {
  const tools = job.tools.filter((t) => MARKS.has(t))
  return (
    <article className="zx-job">
      <div className="zx-job-who">
        <Image src={avatarUrl(job.who)} alt="" width={28} height={28} />
        <span><strong>{job.name}</strong> · {job.role}</span>
      </div>
      <h3>{job.title}</h3>
      <p>{job.body}</p>
      {tools.length > 0 && (
        <ul className="zx-job-tools" aria-label="Works with">
          {tools.map((t) => (
            <li key={t}><span aria-hidden="true">{MARKS.get(t)}</span>{t}</li>
          ))}
        </ul>
      )}
    </article>
  )
}
