import type { 
  Address, 
  EntityRegistration, 
  ProtocolMessage, 
  QueuedMessage
} from '@repo/protocol-core';
import { MessageType, validator } from '@repo/protocol-core';
import { v4 as uuidv4 } from 'uuid';
import { MessageStore } from './messageStore.js';

// Load environment variables
const MESSAGE_TIMEOUT_MS = parseInt(process.env.REGISTRY_MESSAGE_TIMEOUT_MS || '30000', 10);
const MESSAGE_RETRY_INTERVAL_MS = parseInt(process.env.REGISTRY_MESSAGE_RETRY_INTERVAL_MS || '5000', 10);
const MAX_RETRY_ATTEMPTS = parseInt(process.env.REGISTRY_MAX_RETRY_ATTEMPTS || '3', 10);

/**
 * Central Registry/Hub for Impact Protocol
 * Manages entity registration, message routing, and queue management
 */
export class Registry {
  private entities: Map<Address, EntityRegistration> = new Map();
  private messageQueue: QueuedMessage[] = [];
  private messageLogs: QueuedMessage[] = []; // Keep all messages for demo logs
  private offlineDestinations: Set<Address> = new Set(); // Track offline destinations
  private processingInterval: NodeJS.Timeout | null = null;
  private messageStore: MessageStore;

  constructor() {
    this.messageStore = new MessageStore('./data/registry');
    this.startMessageProcessor();
  }

  /**
   * Register a new entity
   */
  registerEntity(registration: EntityRegistration): { success: boolean; error?: string } {
    // Validate registration
    const validation = validator.validateRegistration(registration);
    if (!validation.valid) {
      return {
        success: false,
        error: `Registration validation failed: ${validation.errors?.join(', ')}`
      };
    }

    // Check if entity already exists
    const existingEntity = this.entities.get(registration.address);
    const isRejoin = existingEntity && this.offlineDestinations.has(registration.address);

    // Store entity
    this.entities.set(registration.address, registration);
    console.log(`✅ Entity registered: ${registration.address} (${registration.entityType}${registration.serviceType ? ` - ${registration.serviceType}` : ''})`);

    // If this was a re-joining entity, forward all queued messages
    if (isRejoin) {
      this.offlineDestinations.delete(registration.address);
      console.log(`🔄 Service re-joined: ${registration.address}. Processing queued messages...`);
      this.forwardQueuedMessagesForDestination(registration.address);
    }

    return { success: true };
  }

  /**
   * Unregister an entity
   */
  unregisterEntity(address: Address): boolean {
    const deleted = this.entities.delete(address);
    if (deleted) {
      console.log(`🗑️  Entity unregistered: ${address}`);
    }
    return deleted;
  }

  /**
   * Get entity by address
   */
  getEntity(address: Address): EntityRegistration | undefined {
    return this.entities.get(address);
  }

  /**
   * Get all entities
   */
  getAllEntities(): EntityRegistration[] {
    return Array.from(this.entities.values());
  }

  /**
   * Get entities by type
   */
  getEntitiesByType(entityType: string): EntityRegistration[] {
    return Array.from(this.entities.values()).filter(
      e => e.entityType === entityType
    );
  }

  /**
   * Get services by service type
   */
  getServicesByType(serviceType: string): EntityRegistration[] {
    return Array.from(this.entities.values()).filter(
      e => e.entityType === 'service' && e.serviceType === serviceType
    );
  }

  /**
   * Submit a message to the registry
   */
  async submitMessage(message: ProtocolMessage): Promise<{ success: boolean; messageId?: string; error?: string }> {
    // Store message as received
    this.messageStore.storeMessage(message, 'received');

    // Validate message structure
    const validation = validator.validateMessage(message);
    if (!validation.valid) {
      const error = `Message validation failed: ${validation.errors?.join(', ')}`;
      this.messageStore.updateDisposition(message.id, 'failed', error);
      return {
        success: false,
        error
      };
    }

    // Check if source entity exists
    const sourceEntity = this.entities.get(message.sourceAddress);
    if (!sourceEntity) {
      const error = 'Source entity not registered';
      this.messageStore.updateDisposition(message.id, 'failed', error);
      return {
        success: false,
        error
      };
    }

    // Check if destination entity exists
    const destEntity = this.entities.get(message.destinationAddress);
    if (!destEntity) {
      const error = 'Destination entity not registered';
      this.messageStore.updateDisposition(message.id, 'failed', error);
      return {
        success: false,
        error
      };
    }

    // Skip content validation in registry since content is encrypted (arrives as string)
    // Content validation will be performed in the destination service after decryption
    if (message.messageType === 'request' && typeof message.content === 'string') {
      console.log(
        `ℹ️  Content validation skipped for registry (encrypted content). Service will validate after decryption.`
      );
    }

    // Add to queue with expiration time
    const queuedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + MESSAGE_TIMEOUT_MS).toISOString();
    
    const queuedMessage: QueuedMessage = {
      ...message,
      queuedAt,
      attempts: 0,
      status: 'pending'
    };

    this.messageQueue.push(queuedMessage);
    this.messageLogs.push(queuedMessage); // Keep for logs
    this.messageStore.updateDisposition(message.id, 'pending', undefined);
    
    // Store with expiration info
    this.messageStore.storeMessage(message, 'queued', undefined, queuedAt, expiresAt);
    
    console.log(`📩 Message queued: ${message.id} from ${message.sourceAddress} to ${message.destinationAddress} (expires in ${MESSAGE_TIMEOUT_MS}ms)`);

    return {
      success: true,
      messageId: message.id
    };
  }

  /**
   * Process message queue
   */
  private async processMessageQueue() {
    // First, process expired messages and send errors to source
    this.processExpiredMessages();

    // Then process pending messages
    const pendingMessages = this.messageQueue.filter(m => m.status === 'pending');
    
    for (const message of pendingMessages) {
      // Check if scheduled
      if (message.schedule) {
        const scheduleTime = new Date(message.schedule).getTime();
        const now = Date.now();
        if (scheduleTime > now) {
          continue; // Not yet time to process
        }
      }

      // Check if enough time has passed since last attempt (retry interval)
      if (message.lastAttemptTime) {
        const lastAttempt = new Date(message.lastAttemptTime).getTime();
        const now = Date.now();
        if (now - lastAttempt < MESSAGE_RETRY_INTERVAL_MS) {
          continue; // Not yet time to retry
        }
      }

      message.status = 'processing';
      message.attempts++;
      message.lastAttemptTime = new Date().toISOString();
      this.messageStore.updateDisposition(message.id, 'processing');

      try {
        // Add 500ms delay for demo visualization
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const destEntity = this.entities.get(message.destinationAddress);
        if (!destEntity) {
          // Destination not available - queue for later retry
          throw new Error('Destination entity not found');
        }

        // Forward message to destination endpoint
        const response = await fetch(destEntity.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(message)
        });

        if (response.ok) {
          message.status = 'completed';
          this.messageStore.updateDisposition(message.id, 'completed');
          console.log(`✅ Message delivered: ${message.id}`);
        } else {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(`❌ Message delivery failed: ${message.id}`, error);
        
        const timeElapsed = Date.now() - new Date(message.queuedAt).getTime();
        if (timeElapsed >= MESSAGE_TIMEOUT_MS) {
          // Message has exceeded timeout - discard and send error
          message.status = 'failed';
          this.messageStore.updateDisposition(message.id, 'failed', errorMessage);
          console.error(`💀 Message permanently failed: ${message.id} (timeout exceeded: ${timeElapsed}ms > ${MESSAGE_TIMEOUT_MS}ms)`);
          
          // Mark destination as offline for future reference
          this.offlineDestinations.add(message.destinationAddress);
        } else {
          // Still within timeout window - queue for later retry
          message.status = 'pending'; // Retry
          this.messageStore.updateDisposition(message.id, 'pending', errorMessage);
          
          // Move to queued state with expiration time
          const queuedAt = message.queuedAt;
          const expiresAt = new Date(new Date(queuedAt).getTime() + MESSAGE_TIMEOUT_MS).toISOString();
          this.messageStore.storeMessage(message, 'queued', undefined, queuedAt, expiresAt);
          console.log(`🔄 Retrying message: ${message.id} in ${MESSAGE_RETRY_INTERVAL_MS}ms (attempt ${message.attempts}/${MAX_RETRY_ATTEMPTS + 1})`);
        }
      }
    }

    // Clean up completed/failed messages older than 1 hour
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    this.messageQueue = this.messageQueue.filter(m => {
      if (m.status === 'completed' || m.status === 'failed') {
        const queuedTime = new Date(m.queuedAt).getTime();
        return queuedTime > oneHourAgo;
      }
      return true;
    });
  }

  /**
   * Process expired messages - discard and send error to source
   */
  private async processExpiredMessages() {
    const expiredMessages = this.messageStore.getExpiredMessages();
    
    for (const storedMsg of expiredMessages) {
      const sourceEntity = this.entities.get(storedMsg.message.sourceAddress);
      
      if (sourceEntity) {
        // Send error message back to source
        const errorMessage: ProtocolMessage = {
          id: uuidv4(),
          sourceAddress: storedMsg.message.destinationAddress,
          destinationAddress: storedMsg.message.sourceAddress,
          messageType: MessageType.ERROR,
          content: {
            originalMessageId: storedMsg.message.id,
            error: `Message delivery timeout: Service unavailable for more than ${MESSAGE_TIMEOUT_MS}ms`,
            timestamp: new Date().toISOString()
          },
          timestamp: new Date().toISOString()
        };

        try {
          const response = await fetch(sourceEntity.endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(errorMessage)
          });

          if (response.ok) {
            console.log(`📤 Error notification sent to source: ${storedMsg.message.sourceAddress}`);
          }
        } catch (error) {
          console.error(`❌ Failed to send error notification to source`, error);
        }
      }

      // Mark as discarded
      this.messageStore.updateDisposition(storedMsg.id, 'discarded', 'Message timeout exceeded');
      console.log(`🗑️  Message discarded due to timeout: ${storedMsg.id}`);
    }
  }

  /**
   * Forward all queued messages for a specific destination
   */
  private async forwardQueuedMessagesForDestination(destinationAddress: Address) {
    const queuedMessages = this.messageStore.getQueuedMessagesForDestination(destinationAddress);
    
    console.log(`📨 Forwarding ${queuedMessages.length} queued messages to ${destinationAddress}`);
    
    for (const storedMsg of queuedMessages) {
      // Add back to processing queue
      const queuedMessage: QueuedMessage = {
        ...storedMsg.message,
        queuedAt: new Date().toISOString(),
        attempts: storedMsg.attempts,
        status: 'pending'
      };

      this.messageQueue.push(queuedMessage);
      this.messageLogs.push(queuedMessage);
      this.messageStore.updateDisposition(storedMsg.id, 'pending');
    }
  }

  /**
   * Start message processor
   */
  private startMessageProcessor() {
    this.processingInterval = setInterval(() => {
      this.processMessageQueue();
    }, 1000); // Process every second for high throughput
  }

  /**
   * Get queue statistics
   */
  getQueueStats() {
    return {
      total: this.messageQueue.length,
      pending: this.messageQueue.filter(m => m.status === 'pending').length,
      processing: this.messageQueue.filter(m => m.status === 'processing').length,
      completed: this.messageQueue.filter(m => m.status === 'completed').length,
      failed: this.messageQueue.filter(m => m.status === 'failed').length
    };
  }

  /**
   * Get all message logs (for demo purposes)
   */
  getMessageLogs(): QueuedMessage[] {
    return [...this.messageLogs].reverse(); // Most recent first
  }

  /**
   * Get message store for database queries
   */
  getMessageStore(): MessageStore {
    return this.messageStore;
  }

  /**
   * Shutdown registry
   */
  shutdown() {
    if (this.processingInterval) {
      clearInterval(this.processingInterval);
    }
    console.log('🛑 Registry shutdown');
  }
}
