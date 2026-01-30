import * as dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables from workspace root
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../../../.env');
dotenv.config({ path: envPath });

import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import type { 
  Address, 
  EntityRegistration, 
  ProtocolMessage, 
  MessageType,
  ServiceType,
  EntityType
} from '@repo/protocol-core';
import { smsServiceSchema, validator } from '@repo/protocol-core';
import { 
  getPublicKeyFromPrivateKey, 
  createEthereumAddress,
  generateKeyPair,
  encryptWithPublicKey,
  decryptWithPrivateKey
} from '@repo/crypto-utils';
import { MessageStore } from './messageStore.js';

const app = express();
const PORT = process.env.PORT || 3001;
const REGISTRY_URL = process.env.REGISTRY_URL || 'http://localhost:3000';

// Initialize message store
const messageStore = new MessageStore('./data/sms-service');

// Middleware
app.use(cors());
app.use(express.json());

// Initialize wallet from environment or create new one
let serviceAddress: Address;
let publicKey: string;
let privateKey: string;

if (!process.env.SMS_SERVICE_PRIVATE_KEY) {
  console.error('❌ FATAL ERROR: SMS_SERVICE_PRIVATE_KEY not found in environment variables');
  console.error('Please set SMS_SERVICE_PRIVATE_KEY in your .env file');
  process.exit(1);
}

privateKey = process.env.SMS_SERVICE_PRIVATE_KEY;
publicKey = getPublicKeyFromPrivateKey(privateKey);
serviceAddress = createEthereumAddress(publicKey) as Address;
console.log(`🔑 SMS Service loaded from environment: ${serviceAddress}`);

console.log(`🔐 Public Key: ${publicKey.substring(0, 20)}...`);

// SMS service state
interface SmsRecord {
  messageId: string;
  phoneNumber: string;
  message: string;
  sender?: string;
  status: 'pending' | 'sent' | 'failed';
  timestamp: string;
  requestFrom: Address;
}

const smsRecords: SmsRecord[] = [];

/**
 * Get registration object
 */
function getRegistration(): EntityRegistration {
  return {
    address: serviceAddress,
    entityType: 'service' as EntityType,
    serviceType: 'sms' as ServiceType,
    endpoint: `http://localhost:${PORT}/message`,
    serviceSchema: smsServiceSchema,
    acceptedTokens: [
      '0x0000000000000000000000000000000000000001' as Address // Mock USDC
    ],
    publicKey: publicKey,
    metadata: {
      name: 'SMS Service Provider',
      description: 'Sends SMS messages via protocol',
      version: '1.0.0'
    }
  };
}

/**
 * Register with registry (send as registration message)
 */
async function registerWithRegistry() {
  const registration = getRegistration();

  try {
    const response = await fetch(`${REGISTRY_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(registration)
    });

    if (response.ok) {
      console.log('✅ Successfully registered with registry');
    } else {
      const error = await response.json();
      console.error('❌ Registration failed:', error);
    }
  } catch (error) {
    console.error('❌ Failed to connect to registry:', error);
  }
}

/**
 * Process SMS request
 */
function processSmsRequest(content: any, requestFrom: Address): SmsRecord {
  const { phoneNumber, message, sender } = content;

  const record: SmsRecord = {
    messageId: uuidv4(),
    phoneNumber,
    message,
    sender,
    status: 'pending',
    timestamp: new Date().toISOString(),
    requestFrom
  };

  // Simulate SMS sending
  setTimeout(() => {
    record.status = 'sent';
    console.log(`📱 SMS sent to ${phoneNumber}: "${message.substring(0, 50)}..."`);
  }, 1000);

  smsRecords.push(record);
  return record;
}

/**
 * Handle incoming protocol messages
 */
app.post('/message', (req, res) => {
  try {
    const message: ProtocolMessage = req.body;

    // Store message as received
    messageStore.storeMessage(message, 'received');

    // Verify destination
    if (message.destinationAddress.toLowerCase() !== serviceAddress.toLowerCase()) {
      messageStore.updateDisposition(message.id, 'failed', 'Message not intended for this service');
      return res.status(400).json({
        error: 'Message not intended for this service'
      });
    }

    // Handle service request
    if (message.messageType === 'request') {
      try {
        messageStore.updateDisposition(message.id, 'processing');
        
        // Decrypt content
        const decryptedContentStr = decryptWithPrivateKey(privateKey, message.content);
        const decryptedContent = JSON.parse(decryptedContentStr);

        // Validate decrypted content against schema
        const contentValidation = validator.validateContent(decryptedContent, smsServiceSchema);
        if (!contentValidation.valid) {
          const error = `Content validation failed: ${contentValidation.errors?.join(', ')}`;
          messageStore.updateDisposition(message.id, 'failed', error, decryptedContent);
          throw new Error(error);
        }

        // Process SMS
        const record = processSmsRequest(decryptedContent, message.sourceAddress);

        messageStore.updateDisposition(message.id, 'completed', undefined, decryptedContent);

        // Send response back
        const responseMessage: ProtocolMessage = {
          id: uuidv4(),
          sourceAddress: serviceAddress,
          destinationAddress: message.sourceAddress,
          messageType: 'response' as MessageType,
          content: {
            success: true,
            messageId: record.messageId,
            status: record.status
          },
          timestamp: new Date().toISOString()
        };

        return res.json(responseMessage);
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        messageStore.updateDisposition(message.id, 'failed', `Failed to process SMS request: ${errorMsg}`);
        
        // Send error response
        const errorMessage: ProtocolMessage = {
          id: uuidv4(),
          sourceAddress: serviceAddress,
          destinationAddress: message.sourceAddress,
          messageType: 'error' as MessageType,
          content: {
            error: 'Failed to process SMS request',
            details: errorMsg
          },
          timestamp: new Date().toISOString()
        };

        return res.status(400).json(errorMessage);
      }
    }

    messageStore.updateDisposition(message.id, 'failed', 'Unsupported message type');
    res.status(400).json({
      error: 'Unsupported message type'
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Internal server error';
    res.status(500).json({
      error: errorMsg
    });
  }
});

/**
 * Health check
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'sms',
    address: serviceAddress,
    messagesProcessed: smsRecords.length,
    timestamp: new Date().toISOString()
  });
});

/**
 * Get SMS records (for demo)
 */
app.get('/records', (req, res) => {
  res.json({
    count: smsRecords.length,
    records: smsRecords
  });
});

/**
 * Get detailed record by message ID (includes decrypted content)
 */
app.get('/messages/:messageId/detail', (req, res) => {
  const { messageId } = req.params;
  const storedMessage = messageStore.getMessage(messageId);
  
  if (!storedMessage) {
    return res.status(404).json({ error: 'Message not found' });
  }
  
  // Find the corresponding SMS record
  const smsRecord = smsRecords.find(r => 
    storedMessage.decryptedContent?.phoneNumber === r.phoneNumber &&
    Math.abs(new Date(r.timestamp).getTime() - new Date(storedMessage.receivedAt).getTime()) < 5000
  );
  
  res.json({
    storedMessage,
    smsRecord
  });
});

/**
 * Get stored messages from database
 */
app.get('/messages/stored', (req, res) => {
  const { disposition } = req.query;
  
  if (disposition) {
    const messages = messageStore.getMessagesByDisposition(disposition as any);
    return res.json({
      count: messages.length,
      messages
    });
  }
  
  const messages = messageStore.getAllMessages();
  res.json({
    count: messages.length,
    messages
  });
});

/**
 * Get messages with errors
 */
app.get('/messages/errors', (req, res) => {
  const messages = messageStore.getMessagesWithErrors();
  
  res.json({
    count: messages.length,
    messages
  });
});

/**
 * Get message storage statistics
 */
app.get('/messages/stats', (req, res) => {
  res.json(messageStore.getStats());
});

/**
 * Start server
 */
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   SMS Service Provider                 ║
║   Running on port ${PORT}                 ║
╚════════════════════════════════════════╝
  `);
  console.log(`🌐 Service Endpoint: http://localhost:${PORT}/message`);
  console.log(`📊 Health Check: http://localhost:${PORT}/health`);
  console.log('');

  // Register with registry immediately and every 3 seconds
  registerWithRegistry();
  setInterval(() => registerWithRegistry(), 3000);
});
