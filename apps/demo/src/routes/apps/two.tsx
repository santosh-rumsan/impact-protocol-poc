import { createFileRoute } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '~/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select'
import { appTwoApi, formatAddress } from '~/lib/api'
import { JsonViewer } from '~/components/JsonViewer'
import { getTheme } from '~/lib/theme'

export const Route = createFileRoute('/apps/two')({
  component: AppTwoPage,
})

function AppTwoPage() {
  const queryClient = useQueryClient()
  const [recipientAddress, setRecipientAddress] = useState('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb')
  const [amount, setAmount] = useState('100')
  const [tokenType, setTokenType] = useState<'USDC' | 'USDT' | 'DAI' | 'ETH'>('USDC')
  const [notificationPhone, setNotificationPhone] = useState('+1234567890')
  const theme = getTheme('appTwo')

  const { data: health } = useQuery({
    queryKey: ['app2-health'],
    queryFn: () => appTwoApi.getHealth(),
    refetchInterval: 5000,
  })

  const { data: transactions } = useQuery({
    queryKey: ['app2-transactions'],
    queryFn: () => appTwoApi.getTransactions(),
    refetchInterval: 3000,
  })

  const transferMutation = useMutation({
    mutationFn: (data: { to: string; amount: string; tokenType: string }) =>
      appTwoApi.transferTokens(data.to, data.amount, data.tokenType),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app2-transactions'] })
    },
  })

  const processPaymentMutation = useMutation({
    mutationFn: (data: { recipient: string; amount: string; notificationPhone: string }) =>
      appTwoApi.processPayment(data.recipient, data.amount, data.notificationPhone),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app2-transactions'] })
    },
  })

  const handleTransfer = () => {
    transferMutation.mutate({ to: recipientAddress, amount, tokenType })
  }

  const handleProcessPayment = () => {
    processPaymentMutation.mutate({ 
      recipient: recipientAddress, 
      amount, 
      notificationPhone 
    })
  }

  return (
    <div className="space-y-6">
      {/* Page Header with Theme */}
      <div className={`p-6 rounded-lg ${theme.bg} ${theme.border} border-2`}>
        <div className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${theme.badge} mb-2`}>
          {theme.name}
        </div>
        <h1 className="text-3xl font-bold">Application Two - Payments</h1>
        <p className="text-muted-foreground mt-2">
          Process payments with token transfers and SMS notifications
        </p>
      </div>

      {/* Application Health */}
      <Card className={theme.cardHeader}>
        <CardHeader className={theme.bg}>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Application Health</CardTitle>
              <CardDescription>Port 4002</CardDescription>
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
                <div className="text-sm text-muted-foreground">Transactions Processed</div>
                <div className="text-2xl font-semibold">{health.transactionsProcessed || 0}</div>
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
      <Tabs defaultValue="payment" className="space-y-4">
        <TabsList>
          <TabsTrigger value="payment">Process Payment</TabsTrigger>
          <TabsTrigger value="transfer">Transfer Only</TabsTrigger>
          <TabsTrigger value="history">Transaction History</TabsTrigger>
        </TabsList>

        <TabsContent value="payment" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Process Payment</CardTitle>
              <CardDescription>
                Transfer tokens and send SMS notification to recipient
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Recipient Address</Label>
                <Input
                  placeholder="0x..."
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value.trim())}
                />
                {recipientAddress && !/^0x[a-fA-F0-9]{40}$/.test(recipientAddress) && (
                  <p className="text-xs text-red-600">Invalid format. Must be 0x + 40 hex characters.</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input
                  type="number"
                  placeholder="100"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Notification Phone</Label>
                <Input
                  type="tel"
                  placeholder="+1234567890"
                  value={notificationPhone}
                  onChange={(e) => setNotificationPhone(e.target.value)}
                />
              </div>
              <Button 
                onClick={handleProcessPayment}
                disabled={processPaymentMutation.isPending || !recipientAddress || !amount || !notificationPhone}
              >
                {processPaymentMutation.isPending ? 'Processing...' : 'Process Payment'}
              </Button>
              {processPaymentMutation.isSuccess && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                  <div className="text-sm text-green-800">Payment processed successfully!</div>
                  <div className="mt-2">
                    <JsonViewer data={processPaymentMutation.data} title="Response" />
                  </div>
                </div>
              )}
              {processPaymentMutation.isError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="text-sm text-red-800">
                    Error: {(processPaymentMutation.error as Error).message}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transfer" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Transfer Tokens Only</CardTitle>
              <CardDescription>Send tokens without SMS notification</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Recipient Address</Label>
                <Input
                  placeholder="0x..."
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value.trim())}
                />
                {recipientAddress && !/^0x[a-fA-F0-9]{40}$/.test(recipientAddress) && (
                  <p className="text-xs text-red-600">Invalid format. Must be 0x + 40 hex characters.</p>
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Amount</Label>
                  <Input
                    type="number"
                    placeholder="100"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Token Type</Label>
                  <Select value={tokenType} onValueChange={(value: any) => setTokenType(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USDC">USDC</SelectItem>
                      <SelectItem value="USDT">USDT</SelectItem>
                      <SelectItem value="DAI">DAI</SelectItem>
                      <SelectItem value="ETH">ETH</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button 
                onClick={handleTransfer}
                disabled={transferMutation.isPending || !recipientAddress || !amount}
              >
                {transferMutation.isPending ? 'Transferring...' : 'Transfer Tokens'}
              </Button>
              {transferMutation.isSuccess && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                  <div className="text-sm text-green-800">Transfer completed successfully!</div>
                  <div className="mt-2">
                    <JsonViewer data={transferMutation.data} title="Response" />
                  </div>
                </div>
              )}
              {transferMutation.isError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="text-sm text-red-800">
                    Error: {(transferMutation.error as Error).message}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>Recent transactions processed by this application</CardDescription>
            </CardHeader>
            <CardContent>
              {transactions && transactions.length > 0 ? (
                <div className="space-y-3">
                  {transactions.map((tx: any, index: number) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-mono text-sm text-muted-foreground">{tx.id}</div>
                        <div className="flex gap-2">
                          <Badge variant="secondary">{tx.type}</Badge>
                          <Badge variant={tx.status === 'completed' ? 'default' : 'destructive'}>
                            {tx.status}
                          </Badge>
                        </div>
                      </div>
                      <JsonViewer data={tx} title={`Transaction ${index + 1}`} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  No transactions yet
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Raw Data */}
      <div className="grid gap-4 md:grid-cols-2">
        <JsonViewer data={health} title="Health Data" />
        <JsonViewer data={transactions} title="Transactions Data" />
      </div>
    </div>
  )
}
