import type { IntegrationProviderId, IntegrationProviderInfo } from '#shared/types/integrations'
import { chambermasterProvider } from './chambermaster'
import { icalProvider } from './ical'
import type { IntegrationProvider } from './types'

/** Every platform an organization can connect. A new one is a file next to these and a line here. */
export const INTEGRATION_PROVIDERS: Record<IntegrationProviderId, IntegrationProvider<any>> = {
  chambermaster: chambermasterProvider,
  ical: icalProvider,
}

export type ProviderLookup = (id: string) => IntegrationProvider<any> | undefined

export const integrationProvider: ProviderLookup = (id) =>
  Object.hasOwn(INTEGRATION_PROVIDERS, id) ? INTEGRATION_PROVIDERS[id as IntegrationProviderId] : undefined

export function providerInfo(): IntegrationProviderInfo[] {
  return Object.values(INTEGRATION_PROVIDERS).map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    fields: p.fields,
    needsSecret: p.needsSecret,
  }))
}
