/**
 * Impact Protocol Core Types
 */

// Ethereum address type
export type Address = `0x${string}`;

// Entity types in the protocol
export enum EntityType {
  SERVICE = 'service',
  APPLICATION = 'application'
}

// Service types supported by the protocol
export enum ServiceType {
  SMS = 'sms',
  IVR = 'ivr',
  TOKEN_TRANSFER = 'token_transfer',
  EMAIL = 'email',
  PUSH_NOTIFICATION = 'push_notification'
}

// Message types in the protocol
export enum MessageType {
  REQUEST = 'request',
  RESPONSE = 'response',
  ERROR = 'error',
  PING = 'ping',
  PONG = 'pong'
}

// Entity registration information
export interface EntityRegistration {
  address: Address;
  entityType: EntityType;
  serviceType?: ServiceType; // Required for services
  endpoint: string;
  serviceSchema?: any; // JSON Schema for service-specific content
  acceptedTokens: Address[];
  publicKey: string; // For encryption
  metadata?: Record<string, any>;
}

// Standard protocol message
export interface ProtocolMessage {
  id: string; // Unique message ID
  sourceAddress: Address;
  destinationAddress: Address;
  messageType: MessageType;
  content: any; // Encrypted for requests/responses
  schedule?: string; // ISO 8601 datetime
  metadata?: Record<string, any>;
  timestamp: string; // ISO 8601 datetime
  signature?: string; // Message signature
}

// Message queue item
export interface QueuedMessage extends ProtocolMessage {
  queuedAt: string;
  lastAttemptTime?: string; // ISO 8601 datetime of last attempt
  attempts: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

// Health check response
export interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  metadata?: Record<string, any>;
}

// Registry state
export interface RegistryState {
  entities: Map<Address, EntityRegistration>;
  messageQueue: QueuedMessage[];
}
