import type { ReactNode } from 'react'
import {
  GmailMark, GoogleMark, HubSpotMark, InstagramMark, LinkedInMark, MailchimpMark,
  MetaMark, PipedriveMark, SalesforceMark, SlackMark, TikTokMark, WhatsAppMark,
  WordPressMark, XMark, ZohoMark,
} from '@/components/brand/logos'

/**
 * Every tool Zavorik actually connects to - the one list the whole public site reads,
 * so a count on one page can never disagree with a logo wall on another. Add a tool
 * here only once it is really connected: a buyer who finds their tool missing stops
 * trusting the page, and one who finds a tool that does not work stops trusting us.
 */
export type Integration = { name: string; mark: ReactNode; group: IntegrationGroup; featured?: boolean }
export type IntegrationGroup = 'Where you talk' | 'Marketing & analytics' | 'Sales & CRM' | 'Content & social'

export const INTEGRATIONS: Integration[] = [
  { name: 'Slack', mark: <SlackMark size={22} />, group: 'Where you talk', featured: true },
  { name: 'WhatsApp', mark: <WhatsAppMark size={22} />, group: 'Where you talk', featured: true },
  { name: 'Gmail', mark: <GmailMark size={22} />, group: 'Where you talk', featured: true },
  { name: 'Google Calendar', mark: <GoogleMark size={22} />, group: 'Where you talk' },
  { name: 'Google Analytics', mark: <GoogleMark size={22} />, group: 'Marketing & analytics', featured: true },
  { name: 'Search Console', mark: <GoogleMark size={22} />, group: 'Marketing & analytics' },
  { name: 'Google Sheets', mark: <GoogleMark size={22} />, group: 'Marketing & analytics' },
  { name: 'Google Ads', mark: <GoogleMark size={22} />, group: 'Marketing & analytics' },
  { name: 'Meta Ads', mark: <MetaMark size={22} />, group: 'Marketing & analytics', featured: true },
  { name: 'Mailchimp', mark: <MailchimpMark size={22} />, group: 'Marketing & analytics' },
  { name: 'HubSpot', mark: <HubSpotMark size={22} />, group: 'Sales & CRM', featured: true },
  { name: 'Salesforce', mark: <SalesforceMark size={22} />, group: 'Sales & CRM', featured: true },
  { name: 'Pipedrive', mark: <PipedriveMark size={22} />, group: 'Sales & CRM' },
  { name: 'Zoho CRM', mark: <ZohoMark size={22} />, group: 'Sales & CRM' },
  { name: 'LinkedIn', mark: <LinkedInMark size={22} />, group: 'Content & social', featured: true },
  { name: 'WordPress', mark: <WordPressMark size={22} />, group: 'Content & social' },
  { name: 'Instagram', mark: <InstagramMark size={22} />, group: 'Content & social' },
  { name: 'TikTok', mark: <TikTokMark size={22} />, group: 'Content & social' },
  { name: 'X', mark: <XMark size={22} />, group: 'Content & social' },
]

export const FEATURED_INTEGRATIONS = INTEGRATIONS.filter((i) => i.featured)
export const INTEGRATION_GROUPS: IntegrationGroup[] = ['Where you talk', 'Marketing & analytics', 'Sales & CRM', 'Content & social']
