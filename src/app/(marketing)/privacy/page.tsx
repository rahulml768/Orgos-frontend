import type { Metadata } from 'next'
import { LegalDoc, Section, listStyle } from '../_components/LegalDoc'

/**
 * The privacy policy, written from what the product actually does.
 *
 * It exists because Google and Meta both require a reachable one before an app touching a
 * user's calendar or messages may go live - and because a page claiming practices we do
 * not follow would be worse than none. Every processor named below is one this codebase
 * genuinely calls; every retention claim matches code that enforces it.
 *
 * There is no postal address here on purpose. A sole proprietor working from home has
 * only a home address to give, and publishing it costs them real privacy while adding
 * nothing a reader can use - the contact obligation is met by an address that is read.
 */

export const metadata: Metadata = {
  title: 'Privacy Policy - Zavorik AI',
  description:
    'What Zavorik AI collects, why, who processes it, how long it is kept, and how to have it deleted.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <LegalDoc
      title="Privacy Policy"
      updated="7 August 2026"
      intro={
        <p>
          Zavorik AI is an AI operating system for companies. This policy explains what we
          collect when you use it, what we do with it, who else processes it on our behalf,
          and how to get it deleted. It is written to be checked against the product — if
          something here does not match what the software does, the software is the bug.
        </p>
      }
    >
      <Section heading="1. Who we are">
        <p>
          This service is operated by{' '}
          <strong>Rahul Mittal, sole proprietor trading as Zavorik AI</strong>, based in
          Mohali, Punjab, India. For anything in this policy — including a request to see,
          correct or delete your data — write to{' '}
          <a href="mailto:rahulmittal.768@gmail.com" style={{ color: '#a5b4fc' }}>rahulmittal.768@gmail.com</a>. A postal address is available on request.
        </p>
      </Section>

      <Section heading="2. What we collect">
        <ul style={listStyle}>
          <li>
            <strong>Account details</strong> — your name, email address, and the phone
            number you give us if you choose to reach Alex over WhatsApp.
          </li>
          <li>
            <strong>Workspace content</strong> — what you and your team create in the
            product: chats with Alex and the AI agents, tasks, documents, goals, calendar
            entries, and the notes and files you upload.
          </li>
          <li>
            <strong>Data from services you connect</strong> — only from the accounts you
            explicitly connect, and only the parts needed for the feature you turned on.
          </li>
          <li>
            <strong>Candidate data</strong>, where you use the hiring features — the
            applications, résumés and assessments your applicants submit to you. You are
            the employer and the controller of that data; we process it for you.
          </li>
          <li>
            <strong>Usage and diagnostic logs</strong> — what failed and when, so we can
            fix it.
          </li>
        </ul>
      </Section>

      <Section heading="3. Google user data">
        <p>
          If you connect a Google account, we request only the scopes the feature needs and
          use the data only to provide it:
        </p>
        <ul style={listStyle}>
          <li>
            <strong>Google Calendar</strong> — to show your meetings in the product, to
            create the meetings you ask for (including interviews and their video links),
            and to avoid offering times you are already booked.
          </li>
          <li>
            <strong>Google Analytics and Search Console</strong>, where connected — to
            report on your own website&apos;s performance back to you.
          </li>
        </ul>
        <p>
          We do not sell this data, do not use it for advertising, and do not use it to
          train generalised AI models. Where content is sent to an AI provider to answer
          something you asked, it is sent under that provider&apos;s API terms.
        </p>
        <p>
          Zavorik AI&apos;s use and transfer of information received from Google APIs
          adheres to the{' '}
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            target="_blank"
            rel="noreferrer"
            style={{ color: '#a5b4fc' }}
          >
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>
        <p>
          Disconnecting Google Calendar in the product revokes our access with Google and
          deletes the copies of your events we imported. Meetings the product created in
          your own calendar stay there — other people have already accepted them, and
          removing them from their diaries is not ours to do.
        </p>
      </Section>

      <Section heading="4. WhatsApp">
        <p>
          If you give us your phone number, you can talk to Alex on WhatsApp. We store your
          number to know who is messaging, and the messages themselves as part of your
          workspace history. Remove the number in Settings and that route stops. Messages
          are delivered through Meta&apos;s WhatsApp Business Platform and are subject to
          Meta&apos;s own terms.
        </p>
      </Section>

      <Section heading="5. How we use it">
        <p>
          To run the product for you: answering what you ask, doing the work you delegate,
          remembering context between sessions so you do not repeat yourself, and sending
          you the briefings and alerts you have turned on. We also use aggregated,
          non-identifying figures to understand which features are worth keeping.
        </p>
        <p>
          We do not sell personal data, and we do not share it with anyone for their own
          marketing.
        </p>
      </Section>

      <Section heading="6. Who processes it for us">
        <p>
          These are our sub-processors. Each one receives only what its job requires:
        </p>
        <ul style={listStyle}>
          <li><strong>Supabase</strong> — database and file storage</li>
          <li><strong>Clerk</strong> — sign-in and account security</li>
          <li><strong>Render</strong> — application hosting</li>
          <li>
            <strong>AI providers</strong> — xAI, Groq, Google, DeepSeek, Cerebras and
            Alibaba Cloud, which process the text needed to answer a request
          </li>
          <li>
            <strong>Pipedream and Composio</strong> — connecting the third-party tools you
            authorise
          </li>
          <li><strong>Google</strong> — Calendar, Analytics, Search Console and Ads, where connected</li>
          <li><strong>Meta</strong> — WhatsApp message delivery</li>
          <li><strong>Slack</strong> — where you connect a workspace</li>
          <li><strong>Tavily</strong> — web search when an agent needs to look something up</li>
        </ul>
      </Section>

      <Section heading="7. How long we keep it">
        <p>
          Workspace content is kept while your account is open. Delete your workspace and it
          goes with it.
        </p>
        <p>
          Candidate data has its own clock, because it belongs to someone who does not work
          for you. Applications are erased once your retention period passes, and an
          applicant can ask for erasure at any time. What survives an erasure is an
          anonymous record of the stage they reached and the scores they were given — with
          no name, no contact details and no résumé — so that fairness reporting published
          earlier does not silently change afterwards.
        </p>
      </Section>

      <Section heading="8. Your rights">
        <p>
          You can ask us for a copy of your data, ask us to correct it, or ask us to delete
          it, by writing to{' '}
          <a href="mailto:rahulmittal.768@gmail.com" style={{ color: '#a5b4fc' }}>rahulmittal.768@gmail.com</a>. Depending on where you
          live, you may also have the right to object to certain processing or to complain
          to your data protection authority. We answer within 30 days.
        </p>
      </Section>

      <Section heading="9. Security">
        <p>
          Data is encrypted in transit and at rest. Access to third-party accounts is by
          revocable tokens, held per workspace and never shared between them. Inside the
          product, what someone can see and do is governed by their role.
        </p>
      </Section>

      <Section heading="10. Children">
        <p>Zavorik AI is for businesses and is not intended for anyone under 18.</p>
      </Section>

      <Section heading="11. Changes">
        <p>
          If we change this policy in a way that affects you, we will say so in the product
          before it takes effect rather than quietly changing the date at the top.
        </p>
      </Section>

      <Section heading="12. Governing law">
        <p>
          This policy is governed by the laws of India, and the courts at Mohali, Punjab.
        </p>
      </Section>
    </LegalDoc>
  )
}
