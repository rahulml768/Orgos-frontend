'use client'

import { useEffect, useMemo, useState } from 'react'
import { isOwnOAuthProvider } from '@/lib/integrations/connect'
import { useRouter } from 'next/navigation'
import { useAuthToken } from '@/hooks/useAuthToken'
import {
  Search, Check, Hand, Ban, Loader2, ChevronRight,
} from 'lucide-react'
import {
  integrationsApi,
  type CatalogAction,
  type CatalogConnector,
} from '@/lib/api/integrations.api'
import type { ActionPermission } from '@/lib/integrations/catalog'
import { catalogIdForProvider, connectedCatalogIds } from '@/lib/integrations/providers'
import { ProviderAccounts } from '@/components/features/integrations/ProviderAccounts'
import { LinkedInAuthor } from '@/components/features/integrations/LinkedInAuthor'
import { useIntegrationPermissionsStore } from '@/stores/integration-permissions.store'
import { useIntegrationConnect } from '@/hooks/useIntegrationConnect'
import { ConnectorIcon } from '@/components/integrations/ConnectorIcon'
import { getPageCache, setPageCache } from '@/lib/pageCache'
import { appPage } from '@/components/layout/responsive'
import { isSafeReturnPath, takeOAuthReturn } from '@/lib/integrations/oauth-return'

type CatalogCache = {
  connectors: CatalogConnector[]
  externalTools: CatalogConnector[]
  connected: string[]
}

type Tab = 'connectors' | 'external'

export default function IntegrationsPage() {
  const router = useRouter()
  const { getToken, isSignedIn } = useAuthToken()
  const [tab, setTab] = useState<Tab>('connectors')
  const [search, setSearch] = useState('')
  const [actionSearch, setActionSearch] = useState('')
  const catalogCache = getPageCache<CatalogCache>('integrations:catalog')
  const [connectors, setConnectors] = useState<CatalogConnector[]>(catalogCache?.connectors ?? [])
  const [externalTools, setExternalTools] = useState<CatalogConnector[]>(catalogCache?.externalTools ?? [])
  const [selectedId, setSelectedId] = useState('gmail')
  const [connectedProviders, setConnectedProviders] = useState<Set<string>>(
    new Set(catalogCache?.connected ?? []),
  )
  const [loadingConnections, setLoadingConnections] = useState(!catalogCache)
  const [actions, setActions] = useState<CatalogAction[]>([])
  const [loadingActions, setLoadingActions] = useState(false)
  const [mobileList, setMobileList] = useState(true)

  const selectConnector = (id: string) => {
    setSelectedId(id)
    setMobileList(false)
  }

  const { connecting, errors, connect, disconnect } = useIntegrationConnect(
    connectedProviders,
    setConnectedProviders,
  )

  // Adding a SECOND account of a provider changes nothing the page already watches - the
  // provider was connected before and still is - so the account list would keep showing
  // one until a reload. This re-reads it when a connect finishes.
  const [accountsKey, setAccountsKey] = useState(0)
  useEffect(() => {
    if (!connecting) setAccountsKey(k => k + 1)
  }, [connecting])

  const getPermission = useIntegrationPermissionsStore(s => s.getPermission)
  const setPermission = useIntegrationPermissionsStore(s => s.setPermission)
  const hydrateFromBackend = useIntegrationPermissionsStore(s => s.hydrateFromBackend)

  useEffect(() => {
    if (!isSignedIn) return
    const load = async () => {
      if (!getPageCache('integrations:catalog')) setLoadingConnections(true)
      try {
        const [catalog, token] = await Promise.all([
          integrationsApi.getCatalog(),
          getToken(),
        ])
        setConnectors(catalog.connectors)
        setExternalTools(catalog.external_tools)
        setSelectedId(prev => {
          const inList = [...catalog.connectors, ...catalog.external_tools].some(c => c.id === prev)
          return inList ? prev : (catalog.connectors[0]?.id ?? prev)
        })

        if (!token) return
        const integrations = await integrationsApi.getIntegrations(token)
        const connectedIds = connectedCatalogIds(integrations, catalog.connectors)
        setConnectedProviders(connectedIds)
        setPageCache('integrations:catalog', {
          connectors: catalog.connectors,
          externalTools: catalog.external_tools,
          connected: [...connectedIds],
        } satisfies CatalogCache)

        for (const integration of integrations) {
          const perms = integration.config?.action_permissions
          if (!perms) continue
          const toolId = catalogIdForProvider(integration.provider)
          if (toolId) hydrateFromBackend(toolId, perms)
        }

        // Back to wherever the connection was started from. Someone who hit Connect
        // inside a chat was mid-draft; landing them on this list makes them hunt for a
        // thread by its title, which is where a two-click detour turns into giving up.
        //
        // AFTER the connections have been re-read, not before: leaving earlier would
        // send them back to a chat that still believes nothing is connected, which is
        // the exact complaint this is fixing.
        //
        // The value is validated server-side before it becomes part of a redirect, and
        // checked again here - a relative path only, never protocol-relative, because
        // "//evil.com" is a path to a router and an origin to a browser.
        //
        // Our own OAuth flows (Google Ads, X) come back here with no `next`, so the path
        // remembered before the redirect covers them. Read either way, so it is cleared.
        const next = new URLSearchParams(window.location.search).get('next')
        const remembered = takeOAuthReturn()
        // Only a return FROM sign-in may send them on. That always arrives as a full page
        // load of /integrations; opening Connectors from the sidebar is an in-app move whose
        // document started elsewhere. Without this, a sign-in someone backed out of left its
        // chat path behind, and the Connectors tab bounced them to that chat for 20 minutes.
        const arrivedFromSignIn = (() => {
          try {
            const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
            return !nav || new URL(nav.name).pathname.startsWith('/integrations')
          } catch {
            return true
          }
        })()
        const target = isSafeReturnPath(next) ? next : arrivedFromSignIn ? remembered : null
        if (target) {
          router.replace(target)
        }
      } catch {
        // keep empty
      } finally {
        setLoadingConnections(false)
      }
    }
    load()
  }, [isSignedIn, getToken, hydrateFromBackend, router])

  const catalog = tab === 'connectors' ? connectors : externalTools

  const selected = catalog.find(c => c.id === selectedId) ?? catalog[0]

  useEffect(() => {
    if (!selected) return
    const providerKey = selected.pipedream_app ?? selected.id
    const CK = `integrations:actions:${providerKey}`
    const cachedActions = getPageCache<CatalogAction[]>(CK)
    if (cachedActions) {
      setActions(cachedActions)
      setLoadingActions(false)
      return // actions catalog is static per provider - no background refetch needed
    }
    const loadActions = async () => {
      setLoadingActions(true)
      try {
        const list = await integrationsApi.getActions(providerKey)
        setActions(list)
        setPageCache(CK, list)
      } catch {
        setActions([])
      } finally {
        setLoadingActions(false)
      }
    }
    loadActions()
  }, [selected])

  const handlePermissionChange = async (
    tool: CatalogConnector,
    actionId: string,
    permission: ActionPermission,
  ) => {
    setPermission(tool.id, actionId, permission)
    try {
      const token = await getToken()
      if (!token) return
      const backendProvider = tool.pipedream_app ?? tool.id
      await integrationsApi.updatePermissions(token, backendProvider, { [actionId]: permission })
    } catch {
      // local state kept; user can retry by toggling again
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return catalog
    return catalog.filter(c =>
      c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q),
    )
  }, [catalog, search])

  const connected = tab === 'connectors' ? filtered.filter(c => connectedProviders.has(c.id)) : []
  const notConnected = tab === 'connectors' ? filtered.filter(c => !connectedProviders.has(c.id)) : filtered

  const filteredActions = useMemo(() => {
    const q = actionSearch.trim().toLowerCase()
    if (!q) return actions
    return actions.filter(a =>
      a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q),
    )
  }, [actions, actionSearch])

  const isConnected = selected ? connectedProviders.has(selected.id) : false

  return (
    <div className={`${appPage} bg-white`}>
      <div className="shrink-0 border-b border-[#e6e9ef] bg-white px-4 pt-4 pb-0 sm:px-6 lg:px-8">
        <h1 className="text-[15px] font-semibold text-[#323338]">Customize</h1>
        <div className="mt-4 flex gap-6 overflow-x-auto sm:mt-5 sm:gap-8">
          {([
            ['connectors', 'Connectors'],
            ['external', 'External Tools'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id)
                const first = id === 'connectors' ? connectors[0] : externalTools[0]
                if (first) setSelectedId(first.id)
                setSearch('')
                setActionSearch('')
                setMobileList(true)
              }}
              className={`border-b-2 pb-3 text-sm font-medium transition ${
                tab === id
                  ? 'border-gray-900 text-gray-800'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
        <div className={`w-full shrink-0 flex-col border-b border-gray-100 md:max-h-none md:w-[min(340px,40%)] md:border-b-0 md:border-r ${mobileList ? 'flex min-h-0 flex-1' : 'hidden'} md:flex`}>
          <div className="border-b border-gray-100 p-4">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-gray-300 focus:bg-white"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {loadingConnections && tab === 'connectors' ? (
              <div className="flex items-center justify-center py-12 text-sm text-gray-400">
                <Loader2 size={16} className="mr-2 animate-spin" />
                Loading...
              </div>
            ) : (
              <>
                {tab === 'connectors' && connected.length > 0 && (
                  <ConnectorSection
                    title="CONNECTED"
                    items={connected}
                    selectedId={selectedId}
                    connectedProviders={connectedProviders}
                    onSelect={selectConnector}
                  />
                )}

                <ConnectorSection
                  title={tab === 'connectors' ? 'NOT CONNECTED' : 'TOOLS'}
                  count={notConnected.length}
                  items={notConnected}
                  selectedId={selectedId}
                  connectedProviders={connectedProviders}
                  onSelect={selectConnector}
                />
              </>
            )}
          </div>
        </div>

        <div className={`min-w-0 flex-1 flex-col overflow-y-auto ${!mobileList && selected ? 'flex' : 'hidden'} md:flex`}>
          {selected ? (
            <>
              <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 px-4 py-3 md:hidden">
                <button
                  type="button"
                  onClick={() => setMobileList(true)}
                  className="rounded-md px-2 py-1 text-[12px] font-semibold text-gray-500 hover:bg-gray-50"
                >
                  ← {tab === 'connectors' ? 'Connectors' : 'Tools'}
                </button>
              </div>
              <ConnectorHeader
                connector={selected}
                isConnected={isConnected}
                isExternal={tab === 'external'}
                connecting={connecting === selected.id}
                error={errors[selected.id]}
                onConnect={() => connect(selected.id, selected.pipedream_app)}
                onDisconnect={() => disconnect(selected.id, selected.pipedream_app)}
              />

              {/* A provider can hold more than one account - a personal Gmail and the
                  shared mailbox customers write to. "Connected" alone cannot say which of
                  them Alex sends from, and that is the thing worth knowing. */}
              {isConnected && tab === 'connectors' && (
                <div className="border-b border-gray-100 px-4 py-4 sm:px-6 lg:px-8">
                  <ProviderAccounts
                    provider={selected.id}
                    getToken={getToken}
                    refreshKey={accountsKey}
                    connecting={connecting === selected.id}
                    error={errors[selected.id]}
                    onAddAccount={() => connect(selected.id, selected.pipedream_app)}
                    onAllDisconnected={() => setConnectedProviders(prev => {
                      const next = new Set(prev)
                      next.delete(selected.id)
                      return next
                    })}
                  />
                  {/* LinkedIn only. One connection can post as the person OR as any page
                      they administer, and the post call carries exactly one author - so
                      without this the choice was made silently, and always the person. */}
                  {selected.id === 'linkedin' && (
                    <LinkedInAuthor getToken={getToken} refreshKey={accountsKey} />
                  )}
                </div>
              )}

              {/* X, Google Ads and Calendar are connected through our own OAuth, so a connector
                  catalogue's list of actions says nothing true about them: it is not shown. */}
              {!isOwnOAuthProvider(selected.id, selected.pipedream_app) && (<>
              <div className="border-b border-gray-100 px-4 py-4 sm:px-6 lg:px-8 lg:py-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-gray-900">Actions</h2>
                    <p className="mt-0.5 text-sm text-gray-500">
                      {actions.length} available
                    </p>
                  </div>
                </div>

                <div className="relative mt-4 max-w-md">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    value={actionSearch}
                    onChange={e => setActionSearch(e.target.value)}
                    placeholder="Search actions..."
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-gray-300 focus:bg-white"
                  />
                </div>
              </div>

              <div className="px-4 py-2 sm:px-6 lg:px-8">
                {loadingActions ? (
                  <div className="flex items-center justify-center py-10 text-sm text-gray-400">
                    <Loader2 size={16} className="mr-2 animate-spin" />
                    Loading actions...
                  </div>
                ) : filteredActions.length === 0 ? (
                  <p className="py-8 text-center text-sm text-gray-400">No actions match your search.</p>
                ) : (
                  filteredActions.map(action => (
                    <ActionRow
                      key={action.id}
                      name={action.name}
                      description={action.description}
                      permission={getPermission(
                        selected.id,
                        action.id,
                        action.default_permission,
                      )}
                      onChange={p => handlePermissionChange(selected, action.id, p)}
                    />
                  ))
                )}
              </div>
              </>)}
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-gray-400">
              Select a connector to configure actions
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ConnectorSection({
  title,
  count,
  items,
  selectedId,
  connectedProviders,
  onSelect,
}: {
  title: string
  count?: number
  items: CatalogConnector[]
  selectedId: string
  connectedProviders: Set<string>
  onSelect: (id: string) => void
}) {
  if (items.length === 0) return null

  return (
    <div className="mb-4">
      <p className="mb-2 px-2 text-[11px] font-semibold tracking-wide text-gray-400">
        {title}
        {count !== undefined && ` · ${count}`}
      </p>
      <div className="space-y-0.5">
        {items.map(item => (
          <ConnectorListItem
            key={item.id}
            item={item}
            active={selectedId === item.id}
            connected={connectedProviders.has(item.id)}
            onSelect={() => onSelect(item.id)}
          />
        ))}
      </div>
    </div>
  )
}

function ConnectorListItem({
  item,
  active,
  connected,
  onSelect,
}: {
  item: CatalogConnector
  active: boolean
  connected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
        active ? 'bg-gray-50 ring-1 ring-gray-100' : 'hover:bg-gray-50'
      }`}
    >
      <ConnectorIcon
        iconSlug={item.icon_slug}
        brandColor={item.brand_color}
        brandLabel={item.name.slice(0, 2)}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-gray-900">{item.name}</span>
          {connected && (
            <span className="shrink-0 rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-600">
              Connected
            </span>
          )}
        </div>
        <p className="truncate text-xs text-gray-500">{item.description}</p>
      </div>
      <ChevronRight size={14} className={`shrink-0 ${active ? 'text-gray-500' : 'text-gray-300'}`} />
    </button>
  )
}

function ConnectorHeader({
  connector,
  isConnected,
  isExternal,
  connecting,
  error,
  onConnect,
  onDisconnect,
}: {
  connector: CatalogConnector
  isConnected: boolean
  isExternal: boolean
  connecting: boolean
  error?: string
  onConnect: () => void
  onDisconnect: () => void
}) {
  return (
    <div className="border-b border-gray-100 px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <ConnectorIcon
          iconSlug={connector.icon_slug}
          brandColor={connector.brand_color}
          brandLabel={connector.name.slice(0, 2)}
          size="lg"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-gray-900">{connector.name}</h2>
            {isConnected ? (
              <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-600">
                Connected
              </span>
            ) : (
              <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-500">
                Not connected
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500">{connector.description}</p>
          {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
        </div>

        {!isExternal && (
          <div className="shrink-0 sm:ml-auto">
            {isConnected ? (
              <button
                type="button"
                onClick={onDisconnect}
                className="text-sm font-medium text-red-500 transition hover:text-red-600"
              >
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={onConnect}
                disabled={connecting}
                className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:opacity-60"
              >
                {connecting && <Loader2 size={14} className="animate-spin" />}
                Connect
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function ActionRow({
  name,
  description,
  permission,
  onChange,
}: {
  name: string
  description: string
  permission: ActionPermission
  onChange: (p: ActionPermission) => void
}) {
  // Two lines, the rest on request: catalogue descriptions are written for the model that
  // calls the action, and one of them filled most of the screen.
  const [open, setOpen] = useState(false)
  const long = description.length > 160
  return (
    <div className="flex flex-col gap-3 border-b border-gray-50 py-4 last:border-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-900">{name}</p>
        <p className={`text-xs leading-relaxed text-gray-500 ${open ? '' : 'line-clamp-2'}`}>{description || '-'}</p>
        {long && (
          <button type="button" onClick={() => setOpen(v => !v)} className="mt-0.5 text-[11.5px] font-semibold text-[#5B3DF5] hover:underline">
            {open ? 'Less' : 'More'}
          </button>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <PermissionButton active={permission === 'allow'} label="Allow" tone="green" onClick={() => onChange('allow')}>
          <Check size={11} strokeWidth={2.5} />
        </PermissionButton>
        <PermissionButton active={permission === 'ask'} label="Ask" tone="amber" onClick={() => onChange('ask')}>
          <Hand size={11} />
        </PermissionButton>
        <PermissionButton active={permission === 'remove'} label="Never" tone="gray" onClick={() => onChange('remove')}>
          <Ban size={11} />
        </PermissionButton>
      </div>
    </div>
  )
}

function PermissionButton({
  active,
  label,
  tone,
  onClick,
  children,
}: {
  active: boolean
  label: string
  tone: 'green' | 'amber' | 'gray'
  onClick: () => void
  children: React.ReactNode
}) {
  const activeCls = {
    green: 'border-green-500 bg-green-50 text-green-600 ring-1 ring-green-200',
    amber: 'border-amber-500 bg-amber-50 text-amber-600 ring-1 ring-amber-200',
    gray: 'border-gray-500 bg-gray-100 text-gray-600 ring-1 ring-gray-200',
  }[tone]

  const idleCls = 'border-gray-300 bg-white text-gray-500 hover:border-gray-400 hover:bg-gray-50'

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`flex h-7 w-7 items-center justify-center rounded-full border transition ${
        active ? activeCls : idleCls
      }`}
    >
      {children}
    </button>
  )
}
