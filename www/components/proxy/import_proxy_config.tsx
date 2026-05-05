import { useState, useRef, ChangeEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { createProxyConfig } from '@/api/proxy'
import { ObjToUint8Array } from '@/lib/utils'
import { ClientConfig } from '@/types/client'
import { $proxyTableRefetchTrigger } from '@/store/refetch-trigger'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

export interface ExportedProxyData {
  version: number
  exportedAt: string
  proxies: ExportedProxy[]
}

export interface ExportedProxy {
  name: string
  type: string
  clientId: string
  serverId: string
  originClientId?: string
  config: Record<string, unknown>
}

export const ImportProxyConfigDialog = () => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [importData, setImportData] = useState<ExportedProxy[] | null>(null)
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0, errors: 0 })
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string) as ExportedProxyData
        if (!parsed.proxies || !Array.isArray(parsed.proxies)) {
          toast(t('proxy.import.invalid_format'))
          return
        }
        setImportData(parsed.proxies)
      } catch {
        toast(t('proxy.import.invalid_format'))
      }
    }
    reader.readAsText(file)
  }

  const handleImport = async () => {
    if (!importData) return
    setImporting(true)
    setProgress({ done: 0, total: importData.length, errors: 0 })

    let done = 0
    let errors = 0

    for (const proxy of importData) {
      try {
        await createProxyConfig({
          clientId: proxy.clientId,
          serverId: proxy.serverId,
          config: ObjToUint8Array({
            proxies: [proxy.config],
          } as unknown as ClientConfig),
          overwrite: true,
        })
      } catch {
        errors++
      }
      done++
      setProgress({ done, total: importData.length, errors })
    }

    setImporting(false)
    $proxyTableRefetchTrigger.set(Math.random())

    if (errors === 0) {
      toast(t('proxy.import.success'))
    } else {
      toast(t('proxy.import.partial_success', { done: done - errors, total: importData.length, errors }))
    }

    setOpen(false)
    setImportData(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleOpenChange = (v: boolean) => {
    setOpen(v)
    if (!v) {
      setImportData(null)
      setProgress({ done: 0, total: 0, errors: 0 })
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {t('proxy.import.title')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>{t('proxy.import.title')}</DialogTitle>
          <DialogDescription>{t('proxy.import.description')}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileUpload}
            className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
          />

          {importData && (
            <div className="rounded-md border p-3 max-h-[300px] overflow-auto">
              <p className="text-sm font-medium mb-2">
                {t('proxy.import.preview')} ({importData.length})
              </p>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-1">{t('proxy.item.proxy_name')}</th>
                    <th className="text-left p-1">{t('proxy.item.proxy_type')}</th>
                    <th className="text-left p-1">{t('proxy.item.client_id')}</th>
                    <th className="text-left p-1">{t('proxy.item.server_id')}</th>
                  </tr>
                </thead>
                <tbody>
                  {importData.map((p, i) => (
                    <tr key={i} className="border-b">
                      <td className="p-1">{p.name}</td>
                      <td className="p-1">{p.type}</td>
                      <td className="p-1 truncate max-w-[120px]">{p.clientId}</td>
                      <td className="p-1 truncate max-w-[120px]">{p.serverId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {importing && (
            <div className="text-sm text-muted-foreground">
              {t('proxy.import.progress', { done: progress.done, total: progress.total })}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={handleImport} disabled={!importData || importing}>
            {t('proxy.import.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
