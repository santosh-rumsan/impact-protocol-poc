import { createFileRoute } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Textarea } from '~/components/ui/textarea'
import { Label } from '~/components/ui/label'
import { ivrServiceApi, formatAddress, formatTimestamp } from '~/lib/api'
import { JsonViewer } from '~/components/JsonViewer'
import { MessageDetailModal } from '~/components/MessageDetailModal'
import { MessageDatabaseList } from '~/components/MessageDatabaseList'
import { getTheme } from '~/lib/theme'

export const Route = createFileRoute('/services/ivr')({
  component: IvrServicePage,
})

function IvrServicePage() {
  const queryClient = useQueryClient()
  const [phoneNumber, setPhoneNumber] = useState('+1234567890')
  const [script, setScript] = useState(JSON.stringify([
    { action: 'speak', text: 'Welcome to Impact Protocol' },
    { action: 'gather', prompt: 'Press 1 for SMS, 2 for payments', maxDigits: 1 }
  ], null, 2))
  const [selectedMessage, setSelectedMessage] = useState<any | null>(null)
  const theme = getTheme('ivr')

  const { data: health } = useQuery({
    queryKey: ['ivr-health'],
    queryFn: () => ivrServiceApi.getHealth(),
    refetchInterval: 5000,
  })

  const { data: records } = useQuery({
    queryKey: ['ivr-records'],
    queryFn: () => ivrServiceApi.getRecords(),
    refetchInterval: 3000,
  })

  const { data: messageStats } = useQuery({
    queryKey: ['ivr-message-stats'],
    queryFn: () => ivrServiceApi.getMessageStats(),
    refetchInterval: 3000,
  })

  const { data: storedMessages } = useQuery({
    queryKey: ['ivr-stored-messages'],
    queryFn: () => ivrServiceApi.getStoredMessages(),
    refetchInterval: 3000,
  })

  const makeCallMutation = useMutation({
    mutationFn: (data: { phoneNumber: string; script: any }) =>
      ivrServiceApi.makeCall(data.phoneNumber, data.script),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ivr-records'] })
    },
  })

  const handleMakeCall = () => {
    try {
      const parsedScript = JSON.parse(script)
      makeCallMutation.mutate({ phoneNumber, script: parsedScript })
    } catch (error) {
      console.error('Invalid script JSON:', error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header with Theme */}
      <div className={`p-6 rounded-lg ${theme.bg} ${theme.border} border-2`}>
        <div className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${theme.badge} mb-2`}>
          {theme.name}
        </div>
        <h1 className="text-3xl font-bold">IVR Service</h1>
        <p className="text-muted-foreground mt-2">
          Interactive Voice Response system for automated calls
        </p>
      </div>

      {/* Service Health */}
      <Card className={theme.cardHeader}>
        <CardHeader className={theme.bg}>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Service Health</CardTitle>
              <CardDescription>Port 3002</CardDescription>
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
                <div className="text-sm text-muted-foreground">Calls Processed</div>
                <div className="text-2xl font-semibold">
                  {storedMessages?.messages?.filter(m => m.disposition === 'completed').length || 0}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Failed Calls</div>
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

      {/* Make Call Form */}
      <Card>
        <CardHeader>
          <CardTitle>Make IVR Call</CardTitle>
          <CardDescription>Test the IVR service with a custom call script</CardDescription>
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
            <Label>Call Script (JSON)</Label>
            <Textarea
              placeholder="Enter call script in JSON format..."
              className="font-mono text-sm"
              value={script}
              onChange={(e) => setScript(e.target.value)}
              rows={10}
            />
            <div className="text-xs text-muted-foreground">
              Available actions: speak, gather, play, redirect
            </div>
          </div>
          <Button 
            onClick={handleMakeCall}
            disabled={makeCallMutation.isPending || !phoneNumber || !script}
          >
            {makeCallMutation.isPending ? 'Initiating Call...' : 'Make Call'}
          </Button>
          {makeCallMutation.isSuccess && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-md">
              <div className="text-sm text-green-800">Call initiated successfully!</div>
              {makeCallMutation.data && (
                <div className="mt-2">
                  <JsonViewer data={makeCallMutation.data} title="Response" />
                </div>
              )}
            </div>
          )}
          {makeCallMutation.isError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <div className="text-sm text-red-800">
                Error: {(makeCallMutation.error as Error).message}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Call Records */}
      <Card>
        <CardHeader>
          <CardTitle>Call Records</CardTitle>
          <CardDescription>Recent IVR calls processed by the service</CardDescription>
        </CardHeader>
        <CardContent>
          {records && records.length > 0 ? (
            <div className="space-y-3">
              {records.map((record: any) => (
                <div key={record.callId} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-mono text-sm text-muted-foreground">{record.callId}</div>
                    <Badge variant={
                      record.status === 'completed' ? 'default' : 
                      record.status === 'in-progress' ? 'secondary' : 
                      'destructive'
                    }>
                      {record.status}
                    </Badge>
                  </div>
                  <div className="grid gap-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">To:</span>
                      <span className="font-mono">{record.phoneNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Duration:</span>
                      <span>{record.duration || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Started:</span>
                      <span>{formatTimestamp(record.startTime)}</span>
                    </div>
                    {record.endTime && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Ended:</span>
                        <span>{formatTimestamp(record.endTime)}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              No call records yet
            </div>
          )}
        </CardContent>
      </Card>

      {/* Message Database */}
      <Card>
        <CardHeader>
          <CardTitle>Message Database ({storedMessages?.count || 0} messages)</CardTitle>
          <CardDescription>Protocol messages received by this service</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-6 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{messageStats?.total || 0}</div>
              <div className="text-xs text-muted-foreground">Total</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-600">{messageStats?.received || 0}</div>
              <div className="text-xs text-muted-foreground">Received</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{messageStats?.pending || 0}</div>
              <div className="text-xs text-muted-foreground">Pending</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{messageStats?.processing || 0}</div>
              <div className="text-xs text-muted-foreground">Processing</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{messageStats?.completed || 0}</div>
              <div className="text-xs text-muted-foreground">Completed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{messageStats?.failed || 0}</div>
              <div className="text-xs text-muted-foreground">Failed</div>
            </div>
          </div>
          <MessageDatabaseList
            messages={storedMessages?.messages}
            onMessageClick={setSelectedMessage}
            maxHeight="max-h-[400px]"
          />
        </CardContent>
      </Card>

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
        serviceType="ivr"
      />
    </div>
  )
}
