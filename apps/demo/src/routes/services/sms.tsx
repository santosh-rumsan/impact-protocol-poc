import { createFileRoute } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Textarea } from '~/components/ui/textarea'
import { Label } from '~/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import { smsServiceApi, formatAddress, formatTimestamp } from '~/lib/api'
import { JsonViewer } from '~/components/JsonViewer'
import { LogsViewer } from '~/components/LogsViewer'
import { MessageFlow } from '~/components/MessageFlow'
import { MessageDetailModal } from '~/components/MessageDetailModal'
import { MessageDatabaseList } from '~/components/MessageDatabaseList'
import { getTheme } from '~/lib/theme'

export const Route = createFileRoute('/services/sms')({
  component: SmsServicePage,
})

function SmsServicePage() {
  const queryClient = useQueryClient()
  const [phoneNumber, setPhoneNumber] = useState('+1234567890')
  const [message, setMessage] = useState('Hello from Impact Protocol!')
  const [lastMessageId, setLastMessageId] = useState<string | undefined>()
  const [selectedMessage, setSelectedMessage] = useState<any | null>(null)
  const theme = getTheme('sms')

  const { data: health } = useQuery({
    queryKey: ['sms-health'],
    queryFn: () => smsServiceApi.getHealth(),
    refetchInterval: 5000,
  })

  const { data: records } = useQuery({
    queryKey: ['sms-records'],
    queryFn: () => smsServiceApi.getRecords(),
    refetchInterval: 3000,
  })

  const { data: messageStats } = useQuery({
    queryKey: ['sms-message-stats'],
    queryFn: () => smsServiceApi.getMessageStats(),
    refetchInterval: 3000,
  })

  const { data: storedMessages } = useQuery({
    queryKey: ['sms-stored-messages'],
    queryFn: () => smsServiceApi.getStoredMessages(),
    refetchInterval: 3000,
  })

  const sendSmsMutation = useMutation({
    mutationFn: (data: { phoneNumber: string; message: string }) =>
      smsServiceApi.sendSms(data.phoneNumber, data.message),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['sms-records'] })
      if (result?.messageId) {
        setLastMessageId(result.messageId)
      }
      setMessage('')
    },
  })

  const handleSendSms = () => {
    sendSmsMutation.mutate({ phoneNumber, message })
  }

  return (
    <div className="space-y-6">
      {/* Page Header with Theme */}
      <div className={`p-6 rounded-lg ${theme.bg} ${theme.border} border-2`}>
        <div className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${theme.badge} mb-2`}>
          {theme.name}
        </div>
        <h1 className="text-3xl font-bold">SMS Service</h1>
        <p className="text-muted-foreground mt-2">
          Send text messages and view delivery logs
        </p>
      </div>

      {/* Service Health */}
      <Card className={theme.cardHeader}>
        <CardHeader className={theme.bg}>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Service Health</CardTitle>
              <CardDescription>Port 3001</CardDescription>
            </div>
            <Badge variant={health?.status === 'healthy' ? 'default' : 'destructive'}>
              {health?.status || 'Offline'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {health && (
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <div className="text-sm text-muted-foreground">Address</div>
                <code className="text-xs">{formatAddress(health.address)}</code>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Messages Processed</div>
                <div className="text-2xl font-semibold">
                  {storedMessages?.messages?.filter(m => m.disposition === 'completed').length || 0}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Failed Messages</div>
                <div className="text-2xl font-semibold text-red-600">
                  {storedMessages?.messages?.filter(m => m.disposition === 'failed').length || 0}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Uptime</div>
                <div className="text-lg font-semibold">{health.uptime}</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Send SMS Form and Message Flow */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>Send SMS Message</CardTitle>
            <CardDescription>Test the SMS service by sending a message</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Input
                type="tel"
                placeholder="+1234567890"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Message</Label>
              <Textarea
                placeholder="Enter your message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
              />
            </div>
            <Button 
              onClick={handleSendSms}
              disabled={sendSmsMutation.isPending || !phoneNumber || !message}
            >
              {sendSmsMutation.isPending ? 'Sending...' : 'Send SMS'}
            </Button>
            {sendSmsMutation.isSuccess && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                <div className="text-sm text-green-800">SMS sent successfully!</div>
                {sendSmsMutation.data && (
                  <div className="mt-2">
                    <JsonViewer data={sendSmsMutation.data} title="Response" />
                  </div>
                )}
              </div>
            )}
            {sendSmsMutation.isError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <div className="text-sm text-red-800">
                  Error: {(sendSmsMutation.error as Error).message}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        
        <MessageFlow messageId={lastMessageId} />
      </div>

      {/* SMS Logs */}
      <Tabs defaultValue="records" className="space-y-4">
        <TabsList>
          <TabsTrigger value="records">Service Records</TabsTrigger>
          <TabsTrigger value="database">Message Database</TabsTrigger>
        </TabsList>

        <TabsContent value="records">
          <LogsViewer 
            logs={records?.records || []} 
            title="SMS Service Logs"
          />
        </TabsContent>

        <TabsContent value="database" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Message Database Statistics</CardTitle>
              <CardDescription>Protocol messages received by this service</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-6 gap-4">
                <div className="text-center">
                  <div className="text-3xl font-bold">{messageStats?.total || 0}</div>
                  <div className="text-sm text-muted-foreground">Total</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-gray-600">{messageStats?.received || 0}</div>
                  <div className="text-sm text-muted-foreground">Received</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-yellow-600">{messageStats?.pending || 0}</div>
                  <div className="text-sm text-muted-foreground">Pending</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{messageStats?.processing || 0}</div>
                  <div className="text-sm text-muted-foreground">Processing</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{messageStats?.completed || 0}</div>
                  <div className="text-sm text-muted-foreground">Completed</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-red-600">{messageStats?.failed || 0}</div>
                  <div className="text-sm text-muted-foreground">Failed</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Stored Messages ({storedMessages?.count || 0})</CardTitle>
              <CardDescription>All protocol messages received</CardDescription>
            </CardHeader>
            <CardContent>
              <MessageDatabaseList
                messages={storedMessages?.messages}
                onMessageClick={setSelectedMessage}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Raw Data */}
      <div className="grid gap-4 md:grid-cols-2">
        <JsonViewer data={health} title="Health Data" />
        <JsonViewer data={records} title="Records Data" />
      </div>

      {/* Message Detail Modal */}
      <MessageDetailModal
        message={selectedMessage}
        open={!!selectedMessage}
        onOpenChange={(open) => !open && setSelectedMessage(null)}
        serviceType="sms"
      />
    </div>
  )
}
