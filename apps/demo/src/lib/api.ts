/**
 * API Client for Impact Protocol Services
 */

const REGISTRY_URL = 'http://localhost:3000';
const SMS_SERVICE_URL = 'http://localhost:3001';
const IVR_SERVICE_URL = 'http://localhost:3002';
const TOKEN_SERVICE_URL = 'http://localhost:3003';
const APP_ONE_URL = 'http://localhost:4001';
const APP_TWO_URL = 'http://localhost:4002';

export interface Entity {
  address: string;
  entityType: 'service' | 'application';
  serviceType?: string;
  endpoint: string;
  serviceSchema?: any;
  acceptedTokens: string[];
  publicKey: string;
  metadata?: Record<string, any>;
}

export interface QueueStats {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
}

export interface HealthResponse {
  status: string;
  [key: string]: any;
}

export interface ServiceRecord {
  [key: string]: any;
}

// Registry API
export const registryApi = {
  async getHealth(): Promise<HealthResponse> {
    const res = await fetch(`${REGISTRY_URL}/health`);
    return res.json();
  },

  async getEntities(type?: string, serviceType?: string): Promise<{ count: number; entities: Entity[] }> {
    const params = new URLSearchParams();
    if (type) params.append('type', type);
    if (serviceType) params.append('serviceType', serviceType);
    const url = `${REGISTRY_URL}/entities${params.toString() ? `?${params}` : ''}`;
    const res = await fetch(url);
    return res.json();
  },

  async getEntity(address: string): Promise<Entity> {
    const res = await fetch(`${REGISTRY_URL}/entities/${address}`);
    return res.json();
  },

  async getQueueStats(): Promise<QueueStats> {
    const res = await fetch(`${REGISTRY_URL}/queue/stats`);
    return res.json();
  },

  async submitMessage(message: any): Promise<any> {
    const res = await fetch(`${REGISTRY_URL}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message)
    });
    return res.json();
  },

  async getMessageLogs(): Promise<any[]> {
    const res = await fetch(`${REGISTRY_URL}/messages/logs`);
    return res.json();
  },

  async getStoredMessages(disposition?: string): Promise<{ count: number; messages: any[] }> {
    const params = new URLSearchParams();
    if (disposition) params.append('disposition', disposition);
    const url = `${REGISTRY_URL}/messages/stored${params.toString() ? `?${params}` : ''}`;
    const res = await fetch(url);
    return res.json();
  },

  async getMessagesWithErrors(): Promise<{ count: number; messages: any[] }> {
    const res = await fetch(`${REGISTRY_URL}/messages/errors`);
    return res.json();
  },

  async getMessageStats(): Promise<any> {
    const res = await fetch(`${REGISTRY_URL}/messages/stats`);
    return res.json();
  }
};

// Service API (generic for all services)
export const createServiceApi = (baseUrl: string) => ({
  async getHealth(): Promise<HealthResponse> {
    const res = await fetch(`${baseUrl}/health`);
    return res.json();
  },

  async getRecords(): Promise<{ count: number; [key: string]: any }> {
    const res = await fetch(`${baseUrl}/records`);
    return res.json();
  },

  async getStoredMessages(disposition?: string): Promise<{ count: number; messages: any[] }> {
    const params = new URLSearchParams();
    if (disposition) params.append('disposition', disposition);
    const url = `${baseUrl}/messages/stored${params.toString() ? `?${params}` : ''}`;
    const res = await fetch(url);
    return res.json();
  },

  async getMessagesWithErrors(): Promise<{ count: number; messages: any[] }> {
    const res = await fetch(`${baseUrl}/messages/errors`);
    return res.json();
  },

  async getMessageStats(): Promise<any> {
    const res = await fetch(`${baseUrl}/messages/stats`);
    return res.json();
  }
});

export const smsServiceApi = {
  ...createServiceApi(SMS_SERVICE_URL),

  async sendSms(phoneNumber: string, message: string): Promise<any> {
    // Use app-one to send SMS (app-one handles encryption and proper addressing)
    return appOneApi.sendSms(phoneNumber, message);
  },

  async getMessageDetail(messageId: string): Promise<any> {
    const res = await fetch(`${SMS_SERVICE_URL}/messages/${messageId}/detail`);
    return res.json();
  }
};

export const ivrServiceApi = {
  ...createServiceApi(IVR_SERVICE_URL),

  async makeCall(phoneNumber: string, script: any[]): Promise<any> {
    // Use app-one to make IVR call (app-one handles encryption and proper addressing)
    return appOneApi.makeCall(phoneNumber, script);
  },

  async getMessageDetail(messageId: string): Promise<any> {
    const res = await fetch(`${IVR_SERVICE_URL}/messages/${messageId}/detail`);
    return res.json();
  }
};

export const tokenServiceApi = {
  ...createServiceApi(TOKEN_SERVICE_URL),

  async transferTokens(to: string, amount: string, tokenType: string): Promise<any> {
    // Use app-two to transfer tokens (app-two handles encryption and proper addressing)
    return appTwoApi.transferTokens(to, amount, tokenType);
  },

  async getMessageDetail(messageId: string): Promise<any> {
    const res = await fetch(`${TOKEN_SERVICE_URL}/messages/${messageId}/detail`);
    return res.json();
  }
};

// Application APIs
export const appOneApi = {
  async getHealth(): Promise<HealthResponse> {
    const res = await fetch(`${APP_ONE_URL}/health`);
    return res.json();
  },

  async getRequests(): Promise<{ count: number; requests: any[] }> {
    const res = await fetch(`${APP_ONE_URL}/api/requests`);
    return res.json();
  },

  async getServices(type?: string): Promise<{ count: number; services: Entity[] }> {
    const params = new URLSearchParams();
    if (type) params.append('type', type);
    const url = `${APP_ONE_URL}/api/services${params.toString() ? `?${params}` : ''}`;
    const res = await fetch(url);
    return res.json();
  },

  async sendSms(phoneNumber: string, message: string): Promise<any> {
    const res = await fetch(`${APP_ONE_URL}/api/send-sms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber, message })
    });
    return res.json();
  },

  async makeCall(phoneNumber: string, script: any[], callerId?: string): Promise<any> {
    const res = await fetch(`${APP_ONE_URL}/api/make-call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber, script, callerId })
    });
    return res.json();
  }
};

export const appTwoApi = {
  async getHealth(): Promise<HealthResponse> {
    const res = await fetch(`${APP_TWO_URL}/health`);
    return res.json();
  },

  async getTransactions(): Promise<any[]> {
    const res = await fetch(`${APP_TWO_URL}/api/transactions`);
    return res.json();
  },

  async transferTokens(to: string, amount: string, tokenType: string): Promise<any> {
    const res = await fetch(`${APP_TWO_URL}/api/transfer-tokens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, amount, tokenType })
    });
    return res.json();
  },

  async processPayment(recipient: string, amount: string, notificationPhone: string): Promise<any> {
    const res = await fetch(`${APP_TWO_URL}/api/process-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipient, amount, notificationPhone })
    });
    return res.json();
  }
};

// Helper to format addresses
export function formatAddress(address: string): string {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

// Helper to format timestamps
export function formatTimestamp(timestamp: string): string {
  return new Date(timestamp).toLocaleString();
}
