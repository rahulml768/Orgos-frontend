import type { Metadata } from 'next'
import { LegalDoc, Section, listStyle } from '../_components/LegalDoc'

/**
 * Terms of service.
 *
 * Two clauses here are not boilerplate and are the reason this is worth reading: what an
 * AI agent's output is (section 5), and who the employer is when you use the hiring
 * features (section 7). A product that runs agents and takes job applications has to be
 * explicit about both, and most templates are silent on them.
 */

export const metadata: Metadata = {
  title: 'Terms of Service - Zavorik AI',
  description:
    'The terms you agree to when you use Zavorik AI: what the service does, what you own, and where the limits are.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <LegalDoc
      title="Terms of Service"
      updated="7 August 2026"
      intro={
        <p>
          These terms cover your use of Zavorik AI. By creating a workspace you agree to
          them. They are written to be read once, not skimmed forever.
        </p>
      }
    >
      <Section heading="1. Who you are agreeing with">
        <p>
          Zavorik AI is operated by{' '}
          <strong>Rahul Mittal, sole proprietor trading as Zavorik AI</strong>, based in
          Mohali, Punjab, India. Questions about these terms go to{' '}
          <a href="mailto:rahulmittal.768@gmail.com" style={{ color: '#a5b4fc' }}>rahulmittal.768@gmail.com</a>.
        </p>
      </Section>

      <Section heading="2. What the service is">
        <p>
          Zavorik AI gives you a workspace of AI agents that do work alongside your team —
          drafting, researching, coordinating, and acting in the third-party tools you
          connect. You direct them; they do not act outside what you have set up and
          authorised.
        </p>
      </Section>

      <Section heading="3. Your account">
        <p>
          You are responsible for who you let into your workspace and for what they do
          there. Keep your credentials to yourself, and tell us if you think an account has
          been compromised.
        </p>
      </Section>

      <Section heading="4. Acceptable use">
        <p>You may not use Zavorik AI to:</p>
        <ul style={listStyle}>
          <li>break the law, or help anyone else do so</li>
          <li>send spam, or contact people who have asked not to be contacted</li>
          <li>impersonate a real person or organisation</li>
          <li>publish content you have no right to publish</li>
          <li>discriminate unlawfully in hiring, or advertise roles that are not lawful work</li>
          <li>attack, overload or reverse-engineer the service</li>
        </ul>
      </Section>

      <Section heading="5. What an agent's output is">
        <p>
          The agents produce drafts, analysis and recommendations. They are not legal,
          financial, tax, medical or professional advice, and they can be wrong — including
          confidently wrong.
        </p>
        <p>
          Anything with real consequences — money spent, something published, an offer made,
          a person hired — passes through an approval you control. Approving it is your
          decision and your responsibility. Review before you approve; that gate exists
          because it is the right place for a human, not as a formality.
        </p>
      </Section>

      <Section heading="6. Your data and your content">
        <p>
          What you put in stays yours. We use it to run the service for you, as described in
          the <a href="/privacy" style={{ color: '#a5b4fc' }}>Privacy Policy</a>. We do not
          use your workspace content to train generalised AI models.
        </p>
        <p>
          Output produced for you in your workspace is yours to use. Note that AI-generated
          material may not be protectable by copyright in some countries, and that similar
          output can be produced for someone else.
        </p>
      </Section>

      <Section heading="7. Hiring features — you are the employer">
        <p>
          If you use Zavorik AI to hire, <strong>you</strong> are the employer and the
          controller of your applicants&apos; data. You decide the process, the criteria and
          every hiring decision. We provide the tooling and process what you ask us to on
          your behalf.
        </p>
        <p>
          You are responsible for complying with the employment and data protection law that
          applies to you — which in several places includes telling applicants when
          automated screening is used, and keeping records of how decisions were made. The
          product surfaces those disclosures and keeps those records; using them is your
          obligation, not ours.
        </p>
      </Section>

      <Section heading="8. Third-party services">
        <p>
          When you connect Gmail, Google Calendar, Slack, WhatsApp, an ad platform or
          anything else, that service&apos;s own terms apply to it, and it may change or
          withdraw access at any time. We are not responsible for what a third party does
          with an account you connected to it.
        </p>
      </Section>

      <Section heading="9. Fees">
        <p>
          Paid plans and their prices are as set out at the time you subscribe. Third-party
          costs you incur through the product — ad spend, message fees, a paid external
          agent — are yours, and are billed by whoever charges them.
        </p>
      </Section>

      <Section heading="10. Availability">
        <p>
          We work to keep the service available and will tell you about planned maintenance,
          but we do not promise uninterrupted service. Features change as the product
          develops; where a change removes something you depend on, we will say so rather
          than let you find out.
        </p>
      </Section>

      <Section heading="11. Ending it">
        <p>
          You can stop using Zavorik AI and delete your workspace at any time. We may suspend
          an account that breaks section 4 or puts the service or other customers at risk. On
          termination, your data is deleted according to the Privacy Policy.
        </p>
      </Section>

      <Section heading="12. Warranties and liability">
        <p>
          The service is provided as it is. To the extent the law allows, we exclude implied
          warranties, and our total liability is limited to what you paid us in the twelve
          months before the claim. Nothing here limits liability that cannot lawfully be
          limited.
        </p>
      </Section>

      <Section heading="13. Governing law">
        <p>
          These terms are governed by the laws of India, and the courts at Mohali, Punjab, which have exclusive
          jurisdiction.
        </p>
      </Section>
    </LegalDoc>
  )
}
