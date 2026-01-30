import { useEffect, useState } from 'react';
import { Card } from '~/components/ui/card';

interface FlowStep {
  label: string;
  status: 'pending' | 'active' | 'success' | 'error';
  timestamp?: string;
  details?: string;
}

interface MessageFlowProps {
  messageId?: string;
  autoRefresh?: boolean;
}

export function MessageFlow({ messageId, autoRefresh = true }: MessageFlowProps) {
  const [steps, setSteps] = useState<FlowStep[]>([
    { label: 'Application', status: 'pending' },
    { label: 'Registry Queue', status: 'pending' },
    { label: 'Service', status: 'pending' },
  ]);

  useEffect(() => {
    if (!messageId || !autoRefresh) return;

    const interval = setInterval(() => {
      // In a real implementation, this would fetch the message status from the registry
      // For now, we'll simulate the flow
      setSteps((prev) => {
        const current = [...prev];
        const activeIndex = current.findIndex((s) => s.status === 'active' || s.status === 'pending');
        
        if (activeIndex !== -1 && activeIndex < current.length) {
          if (current[activeIndex].status === 'pending') {
            current[activeIndex] = {
              ...current[activeIndex],
              status: 'active',
              timestamp: new Date().toISOString(),
            };
          } else if (current[activeIndex].status === 'active') {
            current[activeIndex] = {
              ...current[activeIndex],
              status: 'success',
            };
          }
        }
        
        return current;
      });
    }, 500);

    return () => clearInterval(interval);
  }, [messageId, autoRefresh]);

  return (
    <Card className="p-4">
      <h3 className="font-semibold text-sm mb-4">Message Flow</h3>
      <div className="space-y-3">
        {steps.map((step, index) => (
          <div key={index} className="flex items-start gap-3">
            <div className="flex flex-col items-center">
              <div
                className={`w-3 h-3 rounded-full border-2 ${
                  step.status === 'pending'
                    ? 'border-gray-300 bg-white'
                    : step.status === 'active'
                    ? 'border-blue-500 bg-blue-500 animate-pulse'
                    : step.status === 'success'
                    ? 'border-green-500 bg-green-500'
                    : 'border-red-500 bg-red-500'
                }`}
              />
              {index < steps.length - 1 && (
                <div
                  className={`w-0.5 h-8 ${
                    steps[index + 1].status !== 'pending' ? 'bg-green-500' : 'bg-gray-300'
                  }`}
                />
              )}
            </div>
            <div className="flex-1 pb-2">
              <div className="font-medium text-sm">{step.label}</div>
              {step.timestamp && (
                <div className="text-xs text-gray-500">
                  {new Date(step.timestamp).toLocaleTimeString()}
                </div>
              )}
              {step.details && (
                <div className="text-xs text-gray-600 mt-1">{step.details}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
