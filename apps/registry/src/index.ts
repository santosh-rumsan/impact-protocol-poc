import * as dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables from workspace root
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../../../.env');
dotenv.config({ path: envPath });

import express from 'express';
import cors from 'cors';
import { Registry } from './registry.js';
import type { Address, EntityRegistration, ProtocolMessage } from '@repo/protocol-core';
import { 
  getPublicKeyFromPrivateKey, 
  createEthereumAddress,
  generateKeyPair
} from '@repo/crypto-utils';

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize registry address from private key or generate new one
let registryAddress: Address;
let registryPublicKey: string;
let registryPrivateKey: string;

if (!process.env.REGISTRY_PRIVATE_KEY) {
  console.error('❌ FATAL ERROR: REGISTRY_PRIVATE_KEY not found in environment variables');
  console.error('Please set REGISTRY_PRIVATE_KEY in your .env file');
  process.exit(1);
}

registryPrivateKey = process.env.REGISTRY_PRIVATE_KEY;
registryPublicKey = getPublicKeyFromPrivateKey(registryPrivateKey);
registryAddress = createEthereumAddress(registryPublicKey) as Address;
console.log(`🔑 Registry loaded from environment: ${registryAddress}`);

console.log(`🔐 Public Key: ${registryPublicKey.substring(0, 20)}...`);

// Middleware
app.use(cors());
app.use(express.json());

// Initialize registry
const registry = new Registry();

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    entities: registry.getAllEntities().length,
    queue: registry.getQueueStats()
  });
});

/**
 * Register entity
 */
app.post('/register', (req, res) => {
  try {
    const registration: EntityRegistration = req.body;
    const result = registry.registerEntity(registration);
    
    if (result.success) {
      res.status(201).json({
        success: true,
        message: 'Entity registered successfully',
        address: registration.address
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Registration failed'
    });
  }
});

/**
 * Unregister entity
 */
app.delete('/register/:address', (req, res) => {
  const { address } = req.params;
  const success = registry.unregisterEntity(address as any);
  
  if (success) {
    res.json({
      success: true,
      message: 'Entity unregistered successfully'
    });
  } else {
    res.status(404).json({
      success: false,
      error: 'Entity not found'
    });
  }
});

/**
 * Get entity by address
 */
app.get('/entities/:address', (req, res) => {
  const { address } = req.params;
  const entity = registry.getEntity(address as any);
  
  if (entity) {
    res.json(entity);
  } else {
    res.status(404).json({
      error: 'Entity not found'
    });
  }
});

/**
 * Get all entities
 */
app.get('/entities', (req, res) => {
  const { type, serviceType } = req.query;
  
  let entities = registry.getAllEntities();
  
  if (type) {
    entities = registry.getEntitiesByType(type as string);
  }
  
  if (serviceType) {
    entities = registry.getServicesByType(serviceType as string);
  }
  
  res.json({
    count: entities.length,
    entities
  });
});

/**
 * Submit message
 */
app.post('/messages', async (req, res) => {
  try {
    const message: ProtocolMessage = req.body;
    console.log(message);
    const result = await registry.submitMessage(message);
    
    if (result.success) {
      res.status(202).json({
        success: true,
        message: 'Message accepted and queued',
        messageId: result.messageId
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Message submission failed'
    });
  }
});

/**
 * Get queue statistics
 */
app.get('/queue/stats', (req, res) => {
  res.json(registry.getQueueStats());
});

/**
 * Get message logs
 */
app.get('/messages/logs', (req, res) => {
  res.json(registry.getMessageLogs());
});

/**
 * Get stored messages from database
 */
app.get('/messages/stored', (req, res) => {
  const { disposition } = req.query;
  const messageStore = registry.getMessageStore();
  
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
  const messageStore = registry.getMessageStore();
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
  const messageStore = registry.getMessageStore();
  res.json(messageStore.getStats());
});

/**
 * Ping endpoint - for heartbeat checks and registration updates
 */
app.post('/ping', (req, res) => {
  try {
    const { address, registration } = req.body;
    
    if (!address) {
      return res.status(400).json({
        success: false,
        error: 'Address is required'
      });
    }
    
    // If registration is provided, update it
    if (registration) {
      const result = registry.registerEntity(registration);
      return res.json({
        status: 'registered',
        message: result.success ? 're-registered with updated info' : 'ping received',
        timestamp: new Date().toISOString()
      });
    }
    
    // Just return ping response
    res.json({
      status: 'alive',
      message: 'ping received',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Ping failed'
    });
  }
});

/**
 * Start server
 */
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   Impact Protocol Registry/Hub         ║
║   Running on port ${PORT}                 ║
╚════════════════════════════════════════╝
  `);
  console.log(`🌐 Registry API: http://localhost:${PORT}`);
  console.log(`📊 Health Check: http://localhost:${PORT}/health`);
  console.log(`📝 Register Entity: POST http://localhost:${PORT}/register`);
  console.log(`📨 Submit Message: POST http://localhost:${PORT}/messages`);
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  registry.shutdown();
  process.exit(0);
});

process.on('SIGINT', () => {
  registry.shutdown();
  process.exit(0);
});
