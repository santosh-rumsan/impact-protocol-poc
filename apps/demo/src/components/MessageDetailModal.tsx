import { useState, useEffect } from 'react'
import { Button } from '~/components/ui/button'
import { Badge } from '~/components/ui/badge'
import { ScrollArea } from '~/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
} from '~/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import { formatAddress, formatTimestamp, smsServiceApi, ivrServiceApi, tokenServiceApi } from '~/lib/api'
import { Copy, CheckCircle2 } from 'lucide-react'

interface StoredMessage {
  id: string
  message: {
    messageId: string
    messageType: string
    sourceAddress: string
    destinationAddress: string
    [key: string]: any
  }
  disposition: 'received' | 'pending' | 'processing' | 'completed' | 'failed'
  receivedAt: string
  error?: string
  attempts: number
  response?: any
  decryptedContent?: any
}

interface MessageDetailModalProps {
  message: StoredMessage | null
  open: boolean
  onOpenChange: (open: boolean) => void
  serviceType?: 'sms' | 'ivr' | 'token_transfer'
}

export function MessageDetailModal({
  message,
  open,
  onOpenChange,
  serviceType,
}: MessageDetailModalProps) {
  const [copied, setCopied] = useState<string | null>(null)
  const [detailedData, setDetailedData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  // Fetch detailed data when modal opens
  useEffect(() => {
    if (open && message && serviceType) {
      setLoading(true)
      const fetchDetail = async () => {
        try {
          let data
          if (serviceType === 'sms') {
            data = await smsServiceApi.getMessageDetail(message.id)
          } else if (serviceType === 'ivr') {
            data = await ivrServiceApi.getMessageDetail(message.id)
          } else if (serviceType === 'token_transfer') {
            data = await tokenServiceApi.getMessageDetail(message.id)
          }
          setDetailedData(data)
        } catch (error) {
          console.error('Failed to fetch message detail:', error)
        } finally {
          setLoading(false)
        }
      }
      fetchDetail()
    } else {
      setDetailedData(null)
    }
  }, [open, message, serviceType])

  if (!message) return null

  const decryptedContent = detailedData?.storedMessage?.decryptedContent || message.decryptedContent
  const serviceRecord = detailedData?.smsRecord || detailedData?.ivrRecord || detailedData?.tokenRecord

  const jsonString = JSON.stringify(message.message, null, 2)
  const decryptedString = decryptedContent 
    ? JSON.stringify(decryptedContent, null, 2)
    : 'No decrypted content available'
  const serviceRecordString = serviceRecord
    ? JSON.stringify(serviceRecord, null, 2)
    : 'No service record available'
  const responseString = message.response
    ? JSON.stringify(message.response, null, 2)
    : 'No response data available'

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text)
    setCopied(type)
    setTimeout(() => setCopied(null), 2000)
  }

  const dispositionColor = {
    completed: 'bg-green-500/20 text-green-700 border-green-200',
    failed: 'bg-red-500/20 text-red-700 border-red-200',
    processing: 'bg-blue-500/20 text-blue-700 border-blue-200',
    pending: 'bg-yellow-500/20 text-yellow-700 border-yellow-200',
    received: 'bg-gray-500/20 text-gray-700 border-gray-200',
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">
        {/* Header Section */}
        <div className="px-6 py-3 border-b bg-background flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold">Message Details</h2>
          <Badge
            className={`text-xs font-semibold border ${
              dispositionColor[message.disposition as keyof typeof dispositionColor]
            }`}
          >
            {message.disposition.toUpperCase()}
          </Badge>
        </div>

        {/* Main Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left Side - JSON Content */}
          <div className="flex-1 flex flex-col overflow-hidden border-r">
            <Tabs defaultValue="message" className="flex-1 flex flex-col">
              {/* Tabs Header */}
              <div className="border-b bg-background">
                <TabsList className="bg-transparent border-b-0 p-0 h-auto rounded-none gap-6 px-6">
                  <TabsTrigger 
                    value="message" 
                    className="rounded-none border-b-2 border-b-transparent data-[state=active]:border-b-primary px-0 py-2 text-xs font-medium transition-colors"
                  >
                    Message
                  </TabsTrigger>
                  {decryptedContent && (
                    <TabsTrigger 
                      value="decrypted" 
                      className="rounded-none border-b-2 border-b-transparent data-[state=active]:border-b-primary px-0 py-2 text-xs font-medium transition-colors"
                    >
                      Decrypted Content
                    </TabsTrigger>
                  )}
                  {serviceRecord && (
                    <TabsTrigger 
                      value="service-record" 
                      className="rounded-none border-b-2 border-b-transparent data-[state=active]:border-b-primary px-0 py-2 text-xs font-medium transition-colors"
                    >
                      Service Record
                    </TabsTrigger>
                  )}
                  {message.response && (
                    <TabsTrigger 
                      value="response" 
                      className="rounded-none border-b-2 border-b-transparent data-[state=active]:border-b-primary px-0 py-2 text-xs font-medium transition-colors"
                    >
                      Response
                    </TabsTrigger>
                  )}
                  {message.error && (
                    <TabsTrigger 
                      value="error" 
                      className="rounded-none border-b-2 border-b-transparent data-[state=active]:border-b-primary px-0 py-2 text-xs font-medium transition-colors"
                    >
                      Error
                    </TabsTrigger>
                  )}
                </TabsList>
              </div>

              {/* Tab Contents */}
              <TabsContent value="message" className="flex-1 flex flex-col m-0 p-0 overflow-hidden">
                <div className="px-6 py-1.5 border-b bg-background flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">JSON</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(jsonString, 'message')}
                    className="h-7 text-xs gap-1"
                  >
                    {copied === 'message' ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </Button>
                </div>
                <ScrollArea className="flex-1 bg-slate-950 dark:bg-slate-950">
                  <pre className="p-4 text-xs text-slate-100 font-mono whitespace-pre-wrap break-words">
                    {jsonString}
                  </pre>
                </ScrollArea>
              </TabsContent>

              {decryptedContent && (
                <TabsContent value="decrypted" className="flex-1 flex flex-col m-0 p-0 overflow-hidden">
                  <div className="px-6 py-1.5 border-b bg-green-50 dark:bg-green-950/30 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-green-900 dark:text-green-200">Decrypted Content (Plaintext)</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(decryptedString, 'decrypted')}
                      className="h-7 text-xs gap-1"
                    >
                      {copied === 'decrypted' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </Button>
                  </div>
                  <ScrollArea className="flex-1 bg-green-50 dark:bg-green-950/20">
                    <pre className="p-4 text-xs text-green-900 dark:text-green-100 font-mono whitespace-pre-wrap break-words">
                      {loading ? 'Loading...' : decryptedString}
                    </pre>
                  </ScrollArea>
                </TabsContent>
              )}

              {serviceRecord && (
                <TabsContent value="service-record" className="flex-1 flex flex-col m-0 p-0 overflow-hidden">
                  <div className="px-6 py-1.5 border-b bg-blue-50 dark:bg-blue-950/30 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-blue-900 dark:text-blue-200">Service Processing Record</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(serviceRecordString, 'service-record')}
                      className="h-7 text-xs gap-1"
                    >
                      {copied === 'service-record' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </Button>
                  </div>
                  <ScrollArea className="flex-1 bg-blue-50 dark:bg-blue-950/20">
                    <pre className="p-4 text-xs text-blue-900 dark:text-blue-100 font-mono whitespace-pre-wrap break-words">
                      {loading ? 'Loading...' : serviceRecordString}
                    </pre>
                  </ScrollArea>
                </TabsContent>
              )}

              {message.response && (
                <TabsContent value="response" className="flex-1 flex flex-col m-0 p-0 overflow-hidden">
                  <div className="px-6 py-1.5 border-b bg-background flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">JSON</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(responseString, 'response')}
                      className="h-7 text-xs gap-1"
                    >
                      {copied === 'response' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </Button>
                  </div>
                  <ScrollArea className="flex-1 bg-slate-950 dark:bg-slate-950">
                    <pre className="p-4 text-xs text-slate-100 font-mono whitespace-pre-wrap break-words">
                      {responseString}
                    </pre>
                  </ScrollArea>
                </TabsContent>
              )}

              {message.error && (
                <TabsContent value="error" className="flex-1 flex flex-col m-0 p-0 overflow-hidden">
                  <div className="px-6 py-1.5 border-b bg-red-50 dark:bg-red-950/30">
                    <span className="text-xs font-medium text-red-900 dark:text-red-200">Error</span>
                  </div>
                  <ScrollArea className="flex-1 bg-red-50 dark:bg-red-950/20">
                    <div className="p-4">
                      <p className="text-xs text-red-900 dark:text-red-200 font-mono whitespace-pre-wrap break-words">
                        {message.error}
                      </p>
                    </div>
                  </ScrollArea>
                </TabsContent>
              )}
            </Tabs>
          </div>

          {/* Right Side - Metadata Panel */}
          <div className="w-80 flex flex-col bg-slate-50 dark:bg-slate-900/50 overflow-hidden">
            <div className="px-5 py-3 border-b">
              <h3 className="font-semibold text-sm">Details</h3>
            </div>
            
            <ScrollArea className="flex-1">
              <div className="p-5 space-y-4">
                {/* From Address */}
                <div>
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Source
                  </div>
                  <code className="text-xs font-mono bg-background rounded p-2 block break-all leading-tight border">
                    {formatAddress(message.message.sourceAddress)}
                  </code>
                </div>

                {/* To Address */}
                <div>
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Destination
                  </div>
                  <code className="text-xs font-mono bg-background rounded p-2 block break-all leading-tight border">
                    {formatAddress(message.message.destinationAddress)}
                  </code>
                </div>

                {/* Message Type */}
                <div>
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Type
                  </div>
                  <div className="bg-background rounded p-2 border text-xs">
                    <span className="font-mono">{message.message.messageType}</span>
                  </div>
                </div>

                {/* Received Timestamp */}
                <div>
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Received
                  </div>
                  <div className="text-xs">
                    {formatTimestamp(message.receivedAt)}
                  </div>
                </div>

                {/* Attempts */}
                <div>
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                    Attempts
                  </div>
                  <div className="inline-block bg-primary text-primary-foreground rounded-full px-3 py-1 font-bold text-sm">
                    {message.attempts}
                  </div>
                </div>
              </div>
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
