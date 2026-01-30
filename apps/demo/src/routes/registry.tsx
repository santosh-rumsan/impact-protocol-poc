import { createFileRoute } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Textarea } from '~/components/ui/textarea'
import { Label } from '~/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import { registryApi, formatAddress, formatTimestamp } from '~/lib/api'
import { JsonViewer } from '~/components/JsonViewer'
import { MessageDatabaseList } from '~/components/MessageDatabaseList'
import { MessageDetailModal } from '~/components/MessageDetailModal'
import { getTheme } from '~/lib/theme'

export const Route = createFileRoute('/registry')({
  component: RegistryPage,
})

function RegistryPage() {
  const queryClient = useQueryClient()
  const [messagePayload, setMessagePayload] = useState('')
  const [selectedMessage, setSelectedMessage] = useState<any | null>(null)
  const theme = getTheme('registry')

  const { data: health } = useQuery({
    queryKey: ['registry-health'],
    queryFn: () => registryApi.getHealth(),
    refetchInterval: 5000,
  })

  const { data: entities } = useQuery({
    queryKey: ['entities'],
    queryFn: () => registryApi.getEntities(),
    refetchInterval: 5000,
  })

  const { data: queueStats } = useQuery({
    queryKey: ['queue-stats'],
    queryFn: () => registryApi.getQueueStats(),
    refetchInterval: 2000,
  })

  const { data: messageStats } = useQuery({
    queryKey: ['message-stats'],
    queryFn: () => registryApi.getMessageStats(),
    refetchInterval: 2000,
  })

  const { data: storedMessages } = useQuery({
    queryKey: ['stored-messages'],
    queryFn: () => registryApi.getStoredMessages(),
    refetchInterval: 3000,
  })

  const submitMessageMutation = useMutation({
    mutationFn: (message: any) => registryApi.submitMessage(message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['queue-stats'] })
      setMessagePayload('')
    },
  })

  const handleSubmitMessage = () => {
    try {
      const message = JSON.parse(messagePayload)
      submitMessageMutation.mutate(message)
    } catch (error) {
      console.error('Invalid JSON:', error)
    }
  }

  const services = entities?.entities?.filter((e) => e.entityType === 'service') || []
  const applications = entities?.entities?.filter((e) => e.entityType === 'application') || []

  return (
    <div className="space-y-6">
      {/* Page Header with Theme */}
      <div className={`p-6 rounded-lg ${theme.bg} ${theme.border} border-2`}>
        <div className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${theme.badge} mb-2`}>
          {theme.name}
        </div>
        <h1 className="text-3xl font-bold">Registry & Hub</h1>
        <p className="text-muted-foreground mt-2">
          Central registry managing all entities and message routing
        </p>
      </div>

      {/* Registry Health */}
      <Card className={theme.cardHeader}>
        <CardHeader className={theme.bg}>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Registry Health</CardTitle>
              <CardDescription>Port 3000</CardDescription>
            </div>
            <Badge variant={health?.status === 'healthy' ? 'default' : 'destructive'}>
              {health?.status || 'Unknown'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {health && (
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <div className="text-sm text-muted-foreground">Address</div>
                <code className="text-xs">{health.address}</code>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Uptime</div>
                <div className="text-lg font-semibold">{health.uptime}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Entities</div>
                <div className="text-lg font-semibold">{entities?.count || 0}</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="entities" className="space-y-4">
        <TabsList>
          <TabsTrigger value="entities">Registered Entities</TabsTrigger>
          <TabsTrigger value="queue">Message Queue</TabsTrigger>
          <TabsTrigger value="database">Message Database</TabsTrigger>
          <TabsTrigger value="submit">Submit Message</TabsTrigger>
        </TabsList>

        <TabsContent value="entities" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Services ({services.length})</CardTitle>
              <CardDescription>Registered service entities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {services.map((service) => (
                  <div key={service.address} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-semibold">{service.metadata?.name || 'Service'}</div>
                      <Badge>{service.serviceType}</Badge>
                    </div>
                    <div className="grid gap-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Address:</span>
                        <code className="text-xs">{formatAddress(service.address)}</code>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Endpoint:</span>
                        <span>{service.endpoint}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Applications ({applications.length})</CardTitle>
              <CardDescription>Registered application entities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {applications.map((app) => (
                  <div key={app.address} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-semibold">{app.metadata?.name || 'Application'}</div>
                      <Badge variant="secondary">{app.entityType}</Badge>
                    </div>
                    <div className="grid gap-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Address:</span>
                        <code className="text-xs">{formatAddress(app.address)}</code>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Endpoint:</span>
                        <span>{app.endpoint}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="queue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Queue Statistics</CardTitle>
              <CardDescription>Real-time message queue monitoring</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 gap-4 mb-6">
                <div className="text-center">
                  <div className="text-3xl font-bold">{storedMessages?.count || 0}</div>
                  <div className="text-sm text-muted-foreground">Total</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-yellow-600">
                    {storedMessages?.messages?.filter(m => m.disposition === 'pending').length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Pending</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {storedMessages?.messages?.filter(m => m.disposition === 'processing').length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Processing</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {storedMessages?.messages?.filter(m => m.disposition === 'completed').length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Completed</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-red-600">
                    {storedMessages?.messages?.filter(m => m.disposition === 'failed').length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Failed</div>
                </div>
              </div>
              
              <JsonViewer data={queueStats} title="Full Queue Data" />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="database" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Message Database Statistics</CardTitle>
              <CardDescription>All messages stored in database with disposition tracking</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-6 gap-4 mb-6">
                <div className="text-center">
                  <div className="text-3xl font-bold">{storedMessages?.count || 0}</div>
                  <div className="text-sm text-muted-foreground">Total</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-gray-600">{storedMessages?.count || 0}</div>
                  <div className="text-sm text-muted-foreground">Received</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-yellow-600">
                    {storedMessages?.messages?.filter(m => m.disposition === 'pending').length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Pending</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {storedMessages?.messages?.filter(m => m.disposition === 'processing').length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Processing</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {storedMessages?.messages?.filter(m => m.disposition === 'completed').length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Completed</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-red-600">
                    {storedMessages?.messages?.filter(m => m.disposition === 'failed').length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Failed</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Stored Messages ({storedMessages?.count || 0})</CardTitle>
              <CardDescription>All messages persisted to database</CardDescription>
            </CardHeader>
            <CardContent>
              <MessageDatabaseList
                messages={storedMessages?.messages}
                onMessageClick={setSelectedMessage}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="submit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Submit Message to Queue</CardTitle>
              <CardDescription>
                Send a protocol message directly to the registry queue
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Message JSON</Label>
                <Textarea
                  placeholder={`{
  "messageId": "unique-id",
  "from": "0x...",
  "to": "0x...",
  "payload": {
    "type": "sms",
    "data": { ... }
  },
  "timestamp": "${new Date().toISOString()}",
  "signature": "0x..."
}`}
                  className="font-mono text-sm min-h-[300px]"
                  value={messagePayload}
                  onChange={(e) => setMessagePayload(e.target.value)}
                />
              </div>
              <Button 
                onClick={handleSubmitMessage}
                disabled={submitMessageMutation.isPending || !messagePayload}
              >
                {submitMessageMutation.isPending ? 'Submitting...' : 'Submit Message'}
              </Button>
              {submitMessageMutation.isSuccess && (
                <div className="text-sm text-green-600">Message submitted successfully!</div>
              )}
              {submitMessageMutation.isError && (
                <div className="text-sm text-red-600">
                  Error: {(submitMessageMutation.error as Error).message}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Message Detail Modal */}
      <MessageDetailModal
        message={selectedMessage}
        open={!!selectedMessage}
        onOpenChange={(open) => !open && setSelectedMessage(null)}
        serviceType="registry"
      />
    </div>
  )
}


