import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { Badge } from '~/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import { registryApi, smsServiceApi, ivrServiceApi, tokenServiceApi, appOneApi, appTwoApi, formatAddress } from '~/lib/api'
import { JsonViewer } from '~/components/JsonViewer'
import { getTheme } from '~/lib/theme'

export const Route = createFileRoute('/')({
  component: Dashboard,
})

function Dashboard() {
  const theme = getTheme('dashboard')
  const { data: registryHealth } = useQuery({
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

  const { data: smsHealth } = useQuery({
    queryKey: ['sms-health'],
    queryFn: () => smsServiceApi.getHealth(),
    refetchInterval: 5000,
  })

  const { data: ivrHealth } = useQuery({
    queryKey: ['ivr-health'],
    queryFn: () => ivrServiceApi.getHealth(),
    refetchInterval: 5000,
  })

  const { data: tokenHealth } = useQuery({
    queryKey: ['token-health'],
    queryFn: () => tokenServiceApi.getHealth(),
    refetchInterval: 5000,
  })

  const { data: app1Health } = useQuery({
    queryKey: ['app1-health'],
    queryFn: () => appOneApi.getHealth(),
    refetchInterval: 5000,
  })

  const { data: app2Health } = useQuery({
    queryKey: ['app2-health'],
    queryFn: () => appTwoApi.getHealth(),
    refetchInterval: 5000,
  })

  const services = entities?.entities?.filter((e) => e.entityType === 'service') || []
  const applications = entities?.entities?.filter((e) => e.entityType === 'application') || []

  return (
    <div className="space-y-6">
      {/* Page Header with Theme */}
      <div className={`p-6 rounded-lg ${theme.bg} ${theme.border} border-2`}>
        <div className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${theme.badge} mb-2`}>
          {theme.name}
        </div>
        <h1 className="text-3xl font-bold">Impact Protocol Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Real-time monitoring of all services, applications, and message queue
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Registry Status</CardTitle>
            <Badge variant={registryHealth?.status === 'healthy' ? 'default' : 'destructive'}>
              {registryHealth?.status || 'Unknown'}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{entities?.count || 0}</div>
            <p className="text-xs text-muted-foreground">Registered Entities</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Message Queue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{queueStats?.total || 0}</div>
            <p className="text-xs text-muted-foreground">Total Messages</p>
            <div className="mt-2 flex gap-2 text-xs">
              <Badge variant="secondary">{queueStats?.pending || 0} Pending</Badge>
              <Badge variant="secondary">{queueStats?.processing || 0} Processing</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Services</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{services.length}</div>
            <p className="text-xs text-muted-foreground">Active Services</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Applications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{applications.length}</div>
            <p className="text-xs text-muted-foreground">Active Applications</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="services" className="space-y-4">
        <TabsList>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="applications">Applications</TabsTrigger>
          <TabsTrigger value="queue">Message Queue</TabsTrigger>
          <TabsTrigger value="raw">Raw Data</TabsTrigger>
        </TabsList>

        <TabsContent value="services" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>SMS Service</CardTitle>
                <CardDescription>Port 3001</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Status:</span>
                  <Badge variant={smsHealth?.status === 'healthy' ? 'default' : 'destructive'}>
                    {smsHealth?.status || 'Offline'}
                  </Badge>
                </div>
                {smsHealth && (
                  <>
                    <div className="flex justify-between items-center text-sm">
                      <span>Address:</span>
                      <code className="text-xs">{formatAddress(smsHealth.address)}</code>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span>Messages:</span>
                      <span className="font-bold">{smsHealth.messagesProcessed || 0}</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>IVR Service</CardTitle>
                <CardDescription>Port 3002</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Status:</span>
                  <Badge variant={ivrHealth?.status === 'healthy' ? 'default' : 'destructive'}>
                    {ivrHealth?.status || 'Offline'}
                  </Badge>
                </div>
                {ivrHealth && (
                  <>
                    <div className="flex justify-between items-center text-sm">
                      <span>Address:</span>
                      <code className="text-xs">{formatAddress(ivrHealth.address)}</code>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span>Calls:</span>
                      <span className="font-bold">{ivrHealth.callsProcessed || 0}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span>Active:</span>
                      <span className="font-bold">{ivrHealth.activeCalls || 0}</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Token Service</CardTitle>
                <CardDescription>Port 3003</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Status:</span>
                  <Badge variant={tokenHealth?.status === 'healthy' ? 'default' : 'destructive'}>
                    {tokenHealth?.status || 'Offline'}
                  </Badge>
                </div>
                {tokenHealth && (
                  <>
                    <div className="flex justify-between items-center text-sm">
                      <span>Address:</span>
                      <code className="text-xs">{formatAddress(tokenHealth.address)}</code>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span>Transfers:</span>
                      <span className="font-bold">{tokenHealth.transfersProcessed || 0}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span>Success Rate:</span>
                      <span className="font-bold">{tokenHealth.successRate || 'N/A'}</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="applications" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Application 1 - Notifications</CardTitle>
                <CardDescription>Port 4001</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Status:</span>
                  <Badge variant={app1Health?.status === 'healthy' ? 'default' : 'destructive'}>
                    {app1Health?.status || 'Offline'}
                  </Badge>
                </div>
                {app1Health && (
                  <>
                    <div className="flex justify-between items-center text-sm">
                      <span>Address:</span>
                      <code className="text-xs">{formatAddress(app1Health.address)}</code>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span>Requests:</span>
                      <span className="font-bold">{app1Health.requestsSent || 0}</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Application 2 - Payments</CardTitle>
                <CardDescription>Port 4002</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Status:</span>
                  <Badge variant={app2Health?.status === 'healthy' ? 'default' : 'destructive'}>
                    {app2Health?.status || 'Offline'}
                  </Badge>
                </div>
                {app2Health && (
                  <>
                    <div className="flex justify-between items-center text-sm">
                      <span>Address:</span>
                      <code className="text-xs">{formatAddress(app2Health.address)}</code>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span>Transactions:</span>
                      <span className="font-bold">{app2Health.transactionsProcessed || 0}</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="queue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Queue Statistics</CardTitle>
              <CardDescription>Real-time message queue monitoring</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-5 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold">{queueStats?.total || 0}</div>
                    <div className="text-xs text-muted-foreground">Total</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-600">{queueStats?.pending || 0}</div>
                    <div className="text-xs text-muted-foreground">Pending</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{queueStats?.processing || 0}</div>
                    <div className="text-xs text-muted-foreground">Processing</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{queueStats?.completed || 0}</div>
                    <div className="text-xs text-muted-foreground">Completed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">{queueStats?.failed || 0}</div>
                    <div className="text-xs text-muted-foreground">Failed</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="raw" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <JsonViewer data={registryHealth} title="Registry Health" />
            <JsonViewer data={queueStats} title="Queue Stats" />
            <JsonViewer data={services} title="Services" />
            <JsonViewer data={applications} title="Applications" />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
