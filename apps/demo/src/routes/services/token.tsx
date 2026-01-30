import { createFileRoute } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select'
import { tokenServiceApi, formatAddress, formatTimestamp } from '~/lib/api'
import { JsonViewer } from '~/components/JsonViewer'
import { MessageDetailModal } from '~/components/MessageDetailModal'
import { MessageDatabaseList } from '~/components/MessageDatabaseList'
import { getTheme } from '~/lib/theme'

export const Route = createFileRoute('/services/token')({
  component: TokenServicePage,
})

function TokenServicePage() {
  const queryClient = useQueryClient()
  const [toAddress, setToAddress] = useState('0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb')
  const [amount, setAmount] = useState('100')
  const [tokenType, setTokenType] = useState<'USDC' | 'USDT' | 'DAI' | 'ETH'>('USDC')
  const [selectedMessage, setSelectedMessage] = useState<any | null>(null)
  const theme = getTheme('token')

  const { data: health } = useQuery({
    queryKey: ['token-health'],
    queryFn: () => tokenServiceApi.getHealth(),
    refetchInterval: 5000,
  })

  const { data: records } = useQuery({
    queryKey: ['token-records'],
    queryFn: () => tokenServiceApi.getRecords(),
    refetchInterval: 3000,
  })

  const { data: messageStats } = useQuery({
    queryKey: ['token-message-stats'],
    queryFn: () => tokenServiceApi.getMessageStats(),
    refetchInterval: 3000,
  })

  const { data: storedMessages } = useQuery({
    queryKey: ['token-stored-messages'],
    queryFn: () => tokenServiceApi.getStoredMessages(),
    refetchInterval: 3000,
  })

  const transferMutation = useMutation({
    mutationFn: (data: { to: string; amount: string; tokenType: string }) =>
      tokenServiceApi.transferTokens(data.to, data.amount, data.tokenType),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['token-records'] })
    },
  })

  const handleTransfer = () => {
    transferMutation.mutate({ to: toAddress, amount, tokenType })
  }

  return (
    <div className="space-y-6">
      {/* Page Header with Theme */}
      <div className={`p-6 rounded-lg ${theme.bg} ${theme.border} border-2`}>
        <div className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${theme.badge} mb-2`}>
          {theme.name}
        </div>
        <h1 className="text-3xl font-bold">Token Transfer Service</h1>
        <p className="text-muted-foreground mt-2">
          Transfer ERC20 and ERC777 tokens across chains
        </p>
      </div>

      {/* Service Health */}
      <Card className={theme.cardHeader}>
        <CardHeader className={theme.bg}>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Service Health</CardTitle>
              <CardDescription>Port 3003</CardDescription>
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
                <div className="text-sm text-muted-foreground">Transfers Processed</div>
                <div className="text-2xl font-semibold">
                  {storedMessages?.messages?.filter(m => m.disposition === 'completed').length || 0}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Failed Transfers</div>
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

      {/* Transfer Form */}
      <Card>
        <CardHeader>
          <CardTitle>Transfer Tokens</CardTitle>
          <CardDescription>Send tokens to an address on the blockchain</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Recipient Address</Label>
            <Input
              placeholder="0x..."
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
            />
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
            disabled={transferMutation.isPending || !toAddress || !amount}
          >
            {transferMutation.isPending ? 'Processing Transfer...' : 'Transfer Tokens'}
          </Button>
          {transferMutation.isSuccess && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-md">
              <div className="text-sm text-green-800">Transfer initiated successfully!</div>
              {transferMutation.data && (
                <div className="mt-2">
                  <JsonViewer data={transferMutation.data} title="Response" />
                </div>
              )}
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

      {/* Transfer Records */}
      <Card>
        <CardHeader>
          <CardTitle>Transfer Records</CardTitle>
          <CardDescription>Recent token transfers processed by the service</CardDescription>
        </CardHeader>
        <CardContent>
          {records && records.length > 0 ? (
            <div className="space-y-3">
              {records.map((record: any) => (
                <div key={record.transferId} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-mono text-sm text-muted-foreground">{record.transferId}</div>
                    <div className="flex gap-2">
                      <Badge variant="secondary">{record.tokenType}</Badge>
                      <Badge variant={
                        record.status === 'completed' ? 'default' : 
                        record.status === 'pending' ? 'secondary' : 
                        'destructive'
                      }>
                        {record.status}
                      </Badge>
                    </div>
                  </div>
                  <div className="grid gap-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">From:</span>
                      <code className="text-xs">{formatAddress(record.from)}</code>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">To:</span>
                      <code className="text-xs">{formatAddress(record.to)}</code>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Amount:</span>
                      <span className="font-semibold">{record.amount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Chain:</span>
                      <span className="capitalize">{record.chain}</span>
                    </div>
                    {record.txHash && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">TX Hash:</span>
                        <code className="text-xs">{formatAddress(record.txHash)}</code>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Timestamp:</span>
                      <span>{formatTimestamp(record.timestamp)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              No transfer records yet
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
        serviceType="token_transfer"
      />
    </div>
  )
}
