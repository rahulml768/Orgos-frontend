import type { AiNotice } from '../careers/data'

/**
 * The automated-screening disclosure, shown above the application form.
 *
 * Placement is the requirement, not a design choice: NYC Local Law 144 wants the notice
 * BEFORE the tool is used, and the moment of use is the submit button six inches below
 * this. A link to a policy page elsewhere would not be before anything.
 *
 * The summary is always visible; the detail sits in a `<details>` the applicant can open.
 * Collapsing the whole thing would technically disclose while practically hiding it, and
 * printing four hundred words above the name field means nobody reads any of it.
 */
export function AiScreeningNotice({ notice }: { notice: AiNotice }) {
  return (
    <section className="ai-notice" aria-labelledby="ai-notice-heading">
      <h3 id="ai-notice-heading" className="ai-notice__head">
        {notice.headline}
      </h3>
      <p className="ai-notice__summary">{notice.summary}</p>
      <p className="ai-notice__assesses">{notice.what_it_assesses}</p>

      <details className="ai-notice__more">
        <summary>How it works, and what you can ask for</summary>

        <h4>How it works</h4>
        <ul>
          {notice.how_it_works.map(step => (
            <li key={step.title}>
              <strong>{step.title}.</strong> {step.detail}
            </li>
          ))}
        </ul>

        <h4>What it reads</h4>
        <ul>
          {notice.data_used.map(item => <li key={item}>{item}</li>)}
        </ul>

        <h4>What it never reads</h4>
        <ul>
          {notice.data_not_used.map(item => <li key={item}>{item}</li>)}
        </ul>

        <h4>What you can ask for</h4>
        <ul>
          {notice.your_rights.map(right => (
            <li key={right.title}>
              <strong>{right.title}.</strong> {right.detail}
            </li>
          ))}
        </ul>

        <p className="ai-notice__accommodation">{notice.accommodation}</p>
      </details>
    </section>
  )
}
