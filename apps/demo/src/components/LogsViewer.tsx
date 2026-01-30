import { useState } from 'react';
import { Card } from '~/components/ui/card';
import { Badge } from '~/components/ui/badge';
import { ScrollArea } from '~/components/ui/scroll-area';
import { JsonViewer } from '~/components/JsonViewer';

interface LogEntry {
  id?: string;
  messageId?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'sent';
  timestamp: string;
  requestFrom?: string;
  sourceAddress?: string;
  destinationAddress?: string;
  [key: string]: any;
}

interface LogsViewerProps {
  logs: LogEntry[];
  title?: string;
}

export function LogsViewer({ logs, title = 'Message Logs' }: LogsViewerProps) {
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'sent':
        return 'bg-green-500';
      case 'processing':
        return 'bg-blue-500';
      case 'pending':
        return 'bg-yellow-500';
      case 'failed':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getStatusLabel = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <div className="grid grid-cols-2 gap-4">
      <Card className="p-4">
        <h3 className="font-semibold mb-4">{title}</h3>
        <ScrollArea className="h-[500px]">
          <div className="space-y-2">
            {logs.length === 0 ? (
              <div className="text-sm text-gray-500 text-center py-8">No logs yet</div>
            ) : (
              logs.map((log, index) => (
                <button
                  key={log.id || log.messageId || index}
                  onClick={() => setSelectedLog(log)}
                  className={`w-full text-left p-3 rounded border transition-colors ${
                    selectedLog === log
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className={getStatusColor(log.status)}>
                          {getStatusLabel(log.status)}
                        </Badge>
                        {log.messageId && (
                          <span className="text-xs text-gray-500 font-mono truncate">
                            {log.messageId.substring(0, 12)}...
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-600">
                        {new Date(log.timestamp).toLocaleString()}
                      </div>
                      {log.phoneNumber && (
                        <div className="text-xs text-gray-700 mt-1">
                          📱 {log.phoneNumber}
                        </div>
                      )}
                      {log.message && (
                        <div className="text-xs text-gray-700 mt-1 truncate">
                          {log.message}
                        </div>
                      )}
                      {log.sourceAddress && (
                        <div className="text-xs text-gray-600 mt-1 font-mono">
                          From: {log.sourceAddress.substring(0, 10)}...
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold mb-4">Log Details</h3>
        {selectedLog ? (
          <ScrollArea className="h-[500px]">
            <JsonViewer data={selectedLog} />
          </ScrollArea>
        ) : (
          <div className="flex items-center justify-center h-[500px] text-sm text-gray-500">
            Select a log entry to view details
          </div>
        )}
      </Card>
    </div>
  );
}
