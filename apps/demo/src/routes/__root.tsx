import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { Link, useRouterState } from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Badge } from '~/components/ui/badge'
import { ScrollArea } from '~/components/ui/scroll-area'
import { MessageDetailModal } from '~/components/MessageDetailModal'
import { registryApi, formatAddress, formatTimestamp } from '~/lib/api'

import appCss from '../styles.css?url'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 5, // 5 seconds
      refetchOnWindowFocus: false,
    },
  },
})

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
}

// Sidebar component that uses hooks - must be inside QueryClientProvider
function MessagesSidebar({
  onMessageSelect,
}: {
  onMessageSelect: (message: StoredMessage) => void
}) {
  const { data: storedMessages } = useQuery({
    queryKey: ['stored-messages'],
    queryFn: () => registryApi.getStoredMessages(),
    refetchInterval: 3000,
  })
  
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null)
  
  // Highlight newly added messages
  useEffect(() => {
    if (storedMessages?.messages && storedMessages.messages.length > 0) {
      const latestMessage = storedMessages.messages[0]
      if (highlightedMessageId !== latestMessage.id) {
        setHighlightedMessageId(latestMessage.id)
        const timer = setTimeout(() => setHighlightedMessageId(null), 3000)
        return () => clearTimeout(timer)
      }
    }
  }, [storedMessages?.messages, highlightedMessageId])

  return (
    <div className="w-96 border-l bg-muted/30 flex flex-col">
      <div className="px-4 py-6 border-b sticky top-0 bg-background z-10">
        <h2 className="text-lg font-semibold">Messages ({storedMessages?.count || 0})</h2>
        <p className="text-xs text-muted-foreground mt-1">Click to view details</p>
      </div>
      <ScrollArea className="flex-1">
        <div className="space-y-2 p-4">
          {storedMessages?.messages?.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              No messages stored yet
            </div>
          )}
          {storedMessages?.messages?.map((stored) => (
            <button
              key={stored.id}
              onClick={() => onMessageSelect(stored)}
              className={`w-full text-left border rounded-lg p-3 text-sm transition-all duration-500 ${
                highlightedMessageId === stored.id
                  ? 'bg-yellow-200 border-yellow-400 animate-pulse'
                  : 'hover:bg-accent hover:text-accent-foreground'
              } ${highlightedMessageId === stored.id ? 'opacity-100' : 'opacity-100'}`}
              style={
                highlightedMessageId === stored.id
                  ? {
                      animation: `highlight-fade 3s ease-out forwards`,
                    }
                  : undefined
              }
            >
              <div className="flex items-center justify-between mb-2 gap-2">
                <Badge
                  variant={
                    stored.disposition === 'completed'
                      ? 'default'
                      : stored.disposition === 'failed'
                        ? 'destructive'
                        : stored.disposition === 'processing'
                          ? 'default'
                          : 'secondary'
                  }
                  className="text-xs"
                >
                  {stored.disposition}
                </Badge>
              </div>
              <div className="font-mono text-xs mb-1 truncate">
                {stored.message.messageType}
              </div>
              <div className="grid gap-1 text-xs">
                <div className="flex justify-between gap-1">
                  <span className="text-muted-foreground flex-shrink-0">From:</span>
                  <code className="truncate">{formatAddress(stored.message.sourceAddress)}</code>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-muted-foreground flex-shrink-0">To:</span>
                  <code className="truncate">{formatAddress(stored.message.destinationAddress)}</code>
                </div>
              </div>
              <div className="text-xs text-muted-foreground mt-2 truncate">
                {formatTimestamp(stored.receivedAt)}
              </div>
              {stored.error && (
                <div className="mt-2 p-2 bg-red-50 text-red-700 text-xs rounded border border-red-200">
                  Error: {stored.error.substring(0, 50)}...
                </div>
              )}
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Impact Protocol',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),

  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const [selectedMessage, setSelectedMessage] = useState<StoredMessage | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const handleMessageClick = (message: StoredMessage) => {
    setSelectedMessage(message)
    setModalOpen(true)
  }

  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <div className="flex h-screen bg-background">
            <div className="flex flex-col flex-1">
              <nav className="border-b">
                <div className="container mx-auto px-4 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-8">
                      <Link to="/" className="text-xl font-bold">
                        Impact Protocol
                      </Link>
                      <div className="flex space-x-1 text-sm">
                        <Link 
                          to="/" 
                          className="px-3 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border-l-4 border-transparent hover:border-l-slate-500"
                        >
                          Dashboard
                        </Link>
                        <Link 
                          to="/registry" 
                          className="px-3 py-1.5 rounded-md hover:bg-purple-50 dark:hover:bg-purple-950/30 transition-colors border-l-4 border-transparent hover:border-l-purple-500"
                        >
                          Hub (Registry)
                        </Link>
                        <Link 
                          to="/services/sms" 
                          className="px-3 py-1.5 rounded-md hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors border-l-4 border-transparent hover:border-l-emerald-500"
                        >
                          SMS
                        </Link>
                        <Link 
                          to="/services/ivr" 
                          className="px-3 py-1.5 rounded-md hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors border-l-4 border-transparent hover:border-l-blue-500"
                        >
                          IVR
                        </Link>
                        <Link 
                          to="/services/token" 
                          className="px-3 py-1.5 rounded-md hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors border-l-4 border-transparent hover:border-l-amber-500"
                        >
                          Token
                        </Link>
                        <Link 
                          to="/apps/one" 
                          className="px-3 py-1.5 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors border-l-4 border-transparent hover:border-l-rose-500"
                        >
                          App 1
                        </Link>
                        <Link 
                          to="/apps/two" 
                          className="px-3 py-1.5 rounded-md hover:bg-violet-50 dark:hover:bg-violet-950/30 transition-colors border-l-4 border-transparent hover:border-l-violet-500"
                        >
                          App 2
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </nav>
              <main className="flex-1 overflow-auto">
                <div className="container mx-auto px-4 py-8">
                  {children}
                </div>
              </main>
            </div>

            {/* Messages Sidebar - Always visible on the right */}
            <MessagesSidebar
              onMessageSelect={handleMessageClick}
            />
          </div>

          <MessageDetailModal
            message={selectedMessage}
            open={modalOpen}
            onOpenChange={setModalOpen}
          />

          <TanStackDevtools
            config={{
              position: 'bottom-right',
            }}
            plugins={[
              {
                name: 'Tanstack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        </QueryClientProvider>
        <Scripts />
      </body>
    </html>
  )
}
