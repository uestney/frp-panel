import { Providers } from '@/components/providers'
import { RootLayout } from '@/components/layout'
import { Header } from '@/components/header'
import { ProxyConfigList } from '@/components/proxy/proxy_config_list'
import { useState } from 'react'
import { ProxyConfigMutateDialog } from '@/components/proxy/mutate_proxy_config'
import { IdInput } from '@/components/base/id_input'
import { ClientSelector } from '@/components/base/client-selector'
import { ServerSelector } from '@/components/base/server-selector'
import { $proxyTableRefetchTrigger } from '@/store/refetch-trigger'
import { Button } from '@/components/ui/button'
import { listProxyConfig } from '@/api/proxy'
import { createAndDownloadFile } from '@/lib/download'
import { ImportProxyConfigDialog } from '@/components/proxy/import_proxy_config'
import { ExportedProxyData } from '@/components/proxy/import_proxy_config'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

export default function Proxies() {
  const { t } = useTranslation()
  const [keyword, setKeyword] = useState('')
  const [clientID, setClientID] = useState<string | undefined>(undefined)
  const [serverID, setServerID] = useState<string | undefined>(undefined)
  const [exporting, setExporting] = useState(false)

  const triggerRefetch = (n:string) => {
    $proxyTableRefetchTrigger.set(Math.random())
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      const allProxies = []
      let page = 1
      const pageSize = 100

      while (true) {
        const resp = await listProxyConfig({
          page,
          pageSize,
          keyword: keyword || undefined,
          clientId: clientID,
          serverId: serverID,
        })
        allProxies.push(...resp.proxyConfigs)
        if (allProxies.length >= (resp.total ?? 0)) break
        page++
      }

      if (allProxies.length === 0) {
        toast(t('proxy.export.no_data'))
        return
      }

      const exportData: ExportedProxyData = {
        version: 1,
        exportedAt: new Date().toISOString(),
        proxies: allProxies.map((p) => ({
          name: p.name || '',
          type: p.type || '',
          clientId: p.clientId || '',
          serverId: p.serverId || '',
          originClientId: p.originClientId || '',
          config: p.config ? JSON.parse(p.config) : {},
        })),
      }

      createAndDownloadFile(
        `frp-panel-proxies-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(exportData, null, 2),
      )
      toast(t('proxy.export.success', { count: allProxies.length }))
    } catch (e) {
      toast(t('common.failed'), { description: String(e) })
    } finally {
      setExporting(false)
    }
  }

  return (
    <Providers>
      <RootLayout mainHeader={<Header />}>
        <div className="w-full">
          <div className="flex flex-1 flex-col">
            <div className="flex flex-1 flex-row mb-2 gap-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-2">
                <ClientSelector clientID={clientID} setClientID={setClientID} />
                <ServerSelector serverID={serverID} setServerID={setServerID} />
                <IdInput setKeyword={setKeyword} keyword={keyword} refetchTrigger={triggerRefetch} />
                <ProxyConfigMutateDialog />
                <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting}>
                  {t('proxy.export.title')}
                </Button>
                <ImportProxyConfigDialog />
              </div>
            </div>
            <ProxyConfigList Keyword={keyword} ProxyConfigs={[]} ClientID={clientID} ServerID={serverID} />
          </div>
        </div>
      </RootLayout>
    </Providers>
  )
}
