import { Badge } from '~/components/ui/badge'
import { formatAddress, formatTimestamp } from '~/lib/api'

interface StoredMessage {
  id: string
  message: {
    messageType: string
    sourceAddress: string
    targetAddress?: string
  }
  receivedAt: string
  disposition: string
  error?: string
}

interface MessageDatabaseListProps {
  messages: StoredMessage[] | undefined
  onMessageClick: (message: StoredMessage) => void
  maxHeight?: string
}

export function MessageDatabaseList({
  messages,
  onMessageClick,
  maxHeight = 'max-h-[600px]',
}: MessageDatabaseListProps) {
  if (!messages || messages.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-12">
        No messages received yet
      </div>
    )
  }

  const getStatusColor = (disposition: string) => {
    switch (disposition.toLowerCase()) {
      case 'completed':
        return 'bg-green-50 border-green-200 hover:bg-green-100'
      case 'failed':
        return 'bg-red-50 border-red-200 hover:bg-red-100'
      case 'processing':
        return 'bg-blue-50 border-blue-200 hover:bg-blue-100'
      case 'pending':
        return 'bg-yellow-50 border-yellow-200 hover:bg-yellow-100'
      default:
        return 'bg-gray-50 border-gray-200 hover:bg-gray-100'
    }
  }

  const getStatusBadgeVariant = (disposition: string) => {
    switch (disposition.toLowerCase()) {
      case 'completed':
        return 'default'
      case 'failed':
        return 'destructive'
      case 'processing':
      case 'pending':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  return (
    <div className={`${maxHeight} overflow-auto space-y-2 pr-2`}>
      {messages.map((stored) => (
        <div
          key={stored.id}
          className={`border rounded-lg p-2 cursor-pointer transition-all duration-200 ${getStatusColor(
            stored.disposition
          )}`}
          onClick={() => onMessageClick(stored)}
        >
          {/* Header: Status and Timestamp */}
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Badge variant={getStatusBadgeVariant(stored.disposition)} className="capitalize text-xs">
                {stored.disposition}
              </Badge>
              <span className="text-xs font-mono text-muted-foreground">
                {stored.message.messageType}
              </span>
            </div>
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              {formatTimestamp(stored.receivedAt)}
            </span>
          </div>

          {/* Message ID and From on same line */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">ID: </span>
              <code className="font-mono break-all">{stored.id}</code>
            </div>
            <div>
              <span className="text-muted-foreground">From: </span>
              <code className="font-mono break-all">
                {formatAddress(stored.message.sourceAddress)}
              </code>
            </div>
          </div>

          {/* To on separate line if present */}
          {stored.message.targetAddress && (
            <div className="text-xs mt-1">
              <span className="text-muted-foreground">To: </span>
              <code className="font-mono break-all">
                {formatAddress(stored.message.targetAddress)}
              </code>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
