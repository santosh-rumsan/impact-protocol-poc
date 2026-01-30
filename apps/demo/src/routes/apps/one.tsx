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
import { appOneApi, formatAddress } from '~/lib/api'
import { JsonViewer } from '~/components/JsonViewer'
import { getTheme } from '~/lib/theme'

export const Route = createFileRoute('/apps/one')({
  component: AppOnePage,
})

function AppOnePage() {
  const queryClient = useQueryClient()
  const [smsPhone, setSmsPhone] = useState('+1234567890')
  const [smsMessage, setSmsMessage] = useState('Notification from App One')
  const [callPhone, setCallPhone] = useState('+1234567890')
  const [callScript, setCallScript] = useState(JSON.stringify([
    { action: 'speak', text: 'This is a notification from Application One' }
  ], null, 2))
  const theme = getTheme('appOne')

  const { data: health } = useQuery({
    queryKey: ['app1-health'],
    queryFn: () => appOneApi.getHealth(),
    refetchInterval: 5000,
  })

  const { data: requests } = useQuery({
    queryKey: ['app1-requests'],
    queryFn: () => appOneApi.getRequests(),
    refetchInterval: 3000,
  })

  const sendSmsMutation = useMutation({
    mutationFn: (data: { phoneNumber: string; message: string }) =>
      appOneApi.sendSms(data.phoneNumber, data.message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app1-requests'] })
    },
  })

  const makeCallMutation = useMutation({
    mutationFn: (data: { phoneNumber: string; script: any }) =>
      appOneApi.makeCall(data.phoneNumber, data.script),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app1-requests'] })
    },
  })

  const handleSendSms = () => {
    sendSmsMutation.mutate({ phoneNumber: smsPhone, message: smsMessage })
  }

  const handleMakeCall = () => {
    try {
      const parsedScript = JSON.parse(callScript)
      makeCallMutation.mutate({ phoneNumber: callPhone, script: parsedScript })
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
        <h1 className="text-3xl font-bold">Application One - Notifications</h1>
        <p className="text-muted-foreground mt-2">
          Send notifications via SMS and voice calls
        </p>
      </div>

      {/* Application Health */}
      <Card className={theme.cardHeader}>
        <CardHeader className={theme.bg}>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Application Health</CardTitle>
              <CardDescription>Port 4001</CardDescription>
            </div>
            <Badge variant={health?.status === 'healthy' ? 'default' : 'destructive'}>
              {health?.status || 'Offline'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {health && (
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <div className="text-sm text-muted-foreground">Address</div>
                <code className="text-xs">{formatAddress(health.address)}</code>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Requests Sent</div>
                <div className="text-2xl font-semibold">{health.requestsSent || 0}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Uptime</div>
                <div className="text-lg font-semibold">{health.uptime}</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Forms */}
      <Tabs defaultValue="sms" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sms">Send SMS</TabsTrigger>
          <TabsTrigger value="call">Make Call</TabsTrigger>
          <TabsTrigger value="requests">Request History</TabsTrigger>
        </TabsList>

        <TabsContent value="sms" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Send SMS Notification</CardTitle>
              <CardDescription>Send an SMS message through the application</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input
                  type="tel"
                  placeholder="+1234567890"
                  value={smsPhone}
                  onChange={(e) => setSmsPhone(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Message</Label>
                <Textarea
                  placeholder="Enter your notification message..."
                  value={smsMessage}
                  onChange={(e) => setSmsMessage(e.target.value)}
                  rows={4}
                />
              </div>
              <Button 
                onClick={handleSendSms}
                disabled={sendSmsMutation.isPending || !smsPhone || !smsMessage}
              >
                {sendSmsMutation.isPending ? 'Sending...' : 'Send SMS'}
              </Button>
              {sendSmsMutation.isSuccess && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                  <div className="text-sm text-green-800">SMS notification sent successfully!</div>
                  <div className="mt-2">
                    <JsonViewer data={sendSmsMutation.data} title="Response" />
                  </div>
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
        </TabsContent>

        <TabsContent value="call" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Make Voice Call</CardTitle>
              <CardDescription>Initiate an IVR call notification</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input
                  type="tel"
                  placeholder="+1234567890"
                  value={callPhone}
                  onChange={(e) => setCallPhone(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Call Script (JSON)</Label>
                <Textarea
                  placeholder="Enter call script..."
                  className="font-mono text-sm"
                  value={callScript}
                  onChange={(e) => setCallScript(e.target.value)}
                  rows={8}
                />
              </div>
              <Button 
                onClick={handleMakeCall}
                disabled={makeCallMutation.isPending || !callPhone || !callScript}
              >
                {makeCallMutation.isPending ? 'Initiating Call...' : 'Make Call'}
              </Button>
              {makeCallMutation.isSuccess && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                  <div className="text-sm text-green-800">Call initiated successfully!</div>
                  <div className="mt-2">
                    <JsonViewer data={makeCallMutation.data} title="Response" />
                  </div>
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
        </TabsContent>

        <TabsContent value="requests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Request History</CardTitle>
              <CardDescription>Recent requests made by this application</CardDescription>
            </CardHeader>
            <CardContent>
              {requests?.requests && requests.requests.length > 0 ? (
                <div className="space-y-3">
                  {requests.requests.map((request: any, index: number) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant="secondary">{request.type}</Badge>
                        <Badge variant={request.status === 'success' ? 'default' : 'destructive'}>
                          {request.status}
                        </Badge>
                      </div>
                      <JsonViewer data={request} title={`Request ${index + 1}`} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  No requests yet
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Raw Data */}
      <div className="grid gap-4 md:grid-cols-2">
        <JsonViewer data={health} title="Health Data" />
        <JsonViewer data={requests} title="Requests Data" />
      </div>
    </div>
  )
}
