import {
  CONNECTOR_CATALOG,
  EXTERNAL_TOOLS,
  type ConnectorDefinition,
} from './catalog'

const PROVIDER_ALIASES: Record<string, string> = {
  google: 'gmail',
  google_mail: 'gmail',
  googlemail: 'gmail',
  google_workspace: 'gmail',
  mail: 'gmail',
  email: 'gmail',
  gmail_send: 'gmail',
}

const EMAIL_PROVIDER_KEYS = new Set([
  'gmail',
  'google',
  'google_mail',
  'googlemail',
  'mail',
  'email',
])

export function normalizeProvider(provider: string): string {
  if (!provider) return provider
  const key = provider.toLowerCase().trim().replace(/[\s-]/g, '_')
  return PROVIDER_ALIASES[key] ?? key
}

export function isEmailProvider(provider: string): boolean {
  const key = provider.toLowerCase().trim().replace(/[\s-]/g, '_')
  return EMAIL_PROVIDER_KEYS.has(key) || key.includes('mail') || key === 'gmail'
}

export function catalogIdForProvider(provider: string): string | null {
  const norm = normalizeProvider(provider)
  const all = [...CONNECTOR_CATALOG, ...EXTERNAL_TOOLS]

  for (const c of all) {
    if (normalizeProvider(c.id) === norm) return c.id
    if (c.pipedreamApp && normalizeProvider(c.pipedreamApp) === norm) return c.id
  }

  if (isEmailProvider(norm)) return 'gmail'
  return null
}

export function isCatalogConnectorConnected(
  connector: { id: string; pipedreamApp?: string; pipedream_app?: string },
  backendProviders: Set<string>,
): boolean {
  const keys = [connector.id, connector.pipedreamApp ?? connector.pipedream_app]
    .filter((k): k is string => Boolean(k))
    .map(normalizeProvider)

  if (keys.some(k => backendProviders.has(k))) return true
  if (connector.id === 'gmail' && [...backendProviders].some(isEmailProvider)) return true
  return false
}

export function connectedCatalogIds(
  integrations: Array<{ provider: string; status: string }>,
  catalog: Array<{ id: string; pipedreamApp?: string; pipedream_app?: string }> = CONNECTOR_CATALOG,
): Set<string> {
  const backendProviders = new Set(
    integrations
      .filter(i => i.status === 'connected')
      .map(i => normalizeProvider(i.provider)),
  )

  const ids = new Set<string>()
  for (const c of catalog) {
    if (isCatalogConnectorConnected(c, backendProviders)) {
      ids.add(c.id)
    }
  }
  return ids
}
