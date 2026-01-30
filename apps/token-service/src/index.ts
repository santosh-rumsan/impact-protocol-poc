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
import { validator } from '@repo/protocol-core';
import { 
  getPublicKeyFromPrivateKey, 
  createEthereumAddress,
  generateKeyPair,
  encryptWithPublicKey,
  decryptWithPrivateKey
} from '@repo/crypto-utils';
import { MessageStore } from '../../../apps/sms-service/src/messageStore.js';

const app = express();
const PORT = process.env.PORT || 3003;
const REGISTRY_URL = process.env.REGISTRY_URL || 'http://localhost:3000';

// Initialize message store
const messageStore = new MessageStore('./data/token-service');

// Middleware
app.use(cors());
app.use(express.json());

// Initialize wallet from environment or create new one
let serviceAddress: Address;
let publicKey: string;
let privateKey: string;

if (!process.env.TOKEN_SERVICE_PRIVATE_KEY) {
  console.error('❌ FATAL ERROR: TOKEN_SERVICE_PRIVATE_KEY not found in environment variables');
  console.error('Please set TOKEN_SERVICE_PRIVATE_KEY in your .env file');
  process.exit(1);
}

privateKey = process.env.TOKEN_SERVICE_PRIVATE_KEY;
publicKey = getPublicKeyFromPrivateKey(privateKey);
serviceAddress = createEthereumAddress(publicKey) as Address;
console.log(`🔑 Token Service loaded from environment: ${serviceAddress}`);

console.log(`🔐 Public Key: ${publicKey.substring(0, 20)}...`);

// Token service state
interface TokenTransfer {
  transferId: string;
  toAddress: Address;
  amount: string;
  tokenType: string;
  status: 'pending' | 'confirmed' | 'failed';
  transactionHash?: string;
  timestamp: string;
  requestFrom: Address;
}

const transfers: TokenTransfer[] = [];

/**
 * Token Service Schema
 */
const tokenServiceSchema = {
  type: 'object',
  required: ['toAddress', 'amount', 'tokenType'],
  properties: {
    toAddress: { type: 'string', pattern: '^0x[a-fA-F0-9]{40}$' },
    amount: { type: 'string', pattern: '^[0-9]+\\.?[0-9]*$' },
    tokenType: { type: 'string', enum: ['USDC', 'USDT', 'DAI', 'ETH'] }
  }
};

/**
 * Get registration object
 */
function getRegistration(): EntityRegistration {
  return {
    address: serviceAddress,
    entityType: 'service' as EntityType,
    serviceType: 'token_transfer' as ServiceType,
    endpoint: `http://localhost:${PORT}/message`,
    serviceSchema: tokenServiceSchema,
    acceptedTokens: [
      '0x0000000000000000000000000000000000000001' as Address // Mock USDC
    ],
    publicKey: publicKey,
    metadata: {
      name: 'Token Transfer Service',
      description: 'Handles token transfers and payments via protocol',
      version: '1.0.0'
    }
  };
}

/**
 * Register with registry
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
 * Process token transfer request
 */
function processTokenTransfer(content: any, requestFrom: Address): TokenTransfer {
  const { toAddress, amount, tokenType } = content;

  const transfer: TokenTransfer = {
    transferId: uuidv4(),
    toAddress,
    amount,
    tokenType,
    status: 'pending',
    timestamp: new Date().toISOString(),
    requestFrom
  };

  // Simulate token transfer processing
  setTimeout(() => {
    transfer.status = 'confirmed';
    transfer.transactionHash = `0x${Math.random().toString(16).substring(2, 66)}`;
    console.log(`💳 Token transfer confirmed: ${amount} ${tokenType} to ${toAddress}`);
    console.log(`   Transaction: ${transfer.transactionHash}`);
  }, 2000);

  transfers.push(transfer);
  return transfer;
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
        const contentValidation = validator.validateContent(decryptedContent, tokenServiceSchema);
        if (!contentValidation.valid) {
          const error = `Content validation failed: ${contentValidation.errors?.join(', ')}`;
          messageStore.updateDisposition(message.id, 'failed', error, decryptedContent);
          throw new Error(error);
        }

        // Process token transfer
        const transfer = processTokenTransfer(decryptedContent, message.sourceAddress);

        messageStore.updateDisposition(message.id, 'completed', undefined, decryptedContent);

        // Send response back
        const responseMessage: ProtocolMessage = {
          id: uuidv4(),
          sourceAddress: serviceAddress,
          destinationAddress: message.sourceAddress,
          messageType: 'response' as MessageType,
          content: {
            success: true,
            transferId: transfer.transferId,
            status: transfer.status,
            amount: transfer.amount,
            tokenType: transfer.tokenType
          },
          timestamp: new Date().toISOString()
        };

        return res.json(responseMessage);
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        messageStore.updateDisposition(message.id, 'failed', `Failed to process token transfer: ${errorMsg}`);
        
        // Send error response
        const errorMessage: ProtocolMessage = {
          id: uuidv4(),
          sourceAddress: serviceAddress,
          destinationAddress: message.sourceAddress,
          messageType: 'error' as MessageType,
          content: {
            error: 'Failed to process token transfer',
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
    service: 'token_transfer',
    address: serviceAddress,
    transfersProcessed: transfers.length,
    timestamp: new Date().toISOString()
  });
});

/**
 * Get transfer records (for demo)
 */
app.get('/records', (req, res) => {
  res.json({
    count: transfers.length,
    records: transfers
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
  
  // Find the corresponding token transfer record
  const tokenRecord = transfers.find(r => 
    storedMessage.decryptedContent?.to === r.toAddress &&
    storedMessage.decryptedContent?.amount === r.amount &&
    Math.abs(new Date(r.timestamp).getTime() - new Date(storedMessage.receivedAt).getTime()) < 5000
  );
  
  res.json({
    storedMessage,
    tokenRecord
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
║   Token Transfer Service               ║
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
