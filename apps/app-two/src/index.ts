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
  EntityType
} from '@repo/protocol-core';
import { 
  getPublicKeyFromPrivateKey, 
  createEthereumAddress,
  generateKeyPair,
  encryptWithPublicKey,
  decryptWithPrivateKey
} from '@repo/crypto-utils';

const app = express();
const PORT = process.env.PORT || 4002;
const REGISTRY_URL = process.env.REGISTRY_URL || 'http://localhost:3000';

// Middleware
app.use(cors());
app.use(express.json());

// Initialize wallet from environment or create new one
let appAddress: Address;
let publicKey: string;
let privateKey: string;

if (!process.env.APP_TWO_PRIVATE_KEY) {
  console.error('❌ FATAL ERROR: APP_TWO_PRIVATE_KEY not found in environment variables');
  console.error('Please set APP_TWO_PRIVATE_KEY in your .env file');
  process.exit(1);
}

privateKey = process.env.APP_TWO_PRIVATE_KEY;
publicKey = getPublicKeyFromPrivateKey(privateKey);
appAddress = createEthereumAddress(publicKey) as Address;
console.log(`🔑 Application 2 loaded from environment: ${appAddress}`);

console.log(`🔐 Public Key: ${publicKey.substring(0, 20)}...`);

// Application state
interface ServiceRequest {
  requestId: string;
  serviceType: string;
  serviceAddress: Address;
  content: any;
  status: 'sent' | 'completed' | 'failed';
  response?: any;
  timestamp: string;
}

const requests: ServiceRequest[] = [];

/**
 * Get registration object
 */
function getRegistration(): EntityRegistration {
  return {
    address: appAddress,
    entityType: 'application' as EntityType,
    endpoint: `http://localhost:${PORT}/message`,
    acceptedTokens: [
      '0x0000000000000000000000000000000000000001' as Address // Mock USDC
    ],
    publicKey: publicKey,
    metadata: {
      name: 'Application Two - Payment Service',
      description: 'Application for payment processing and transactions',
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
 * Send ping to registry with registration info
 */
async function pingRegistry() {
  try {
    const response = await fetch(`${REGISTRY_URL}/ping`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        address: appAddress,
        registration: getRegistration()
      })
    });

    if (response.ok) {
      const result = await response.json();
      if (result.status === 'registered' && result.message.includes('re-registered')) {
        console.log('✅ Automatically re-registered with registry');
      }
    } else {
      console.error('❌ Ping failed:', await response.json());
    }
  } catch (error) {
    console.error('❌ Failed to ping registry:', error);
  }
}

/**
 * Get available services
 */
async function getAvailableServices(serviceType?: string) {
  try {
    const url = serviceType 
      ? `${REGISTRY_URL}/entities?type=service&serviceType=${serviceType}`
      : `${REGISTRY_URL}/entities?type=service`;
    
    const response = await fetch(url);
    const data = await response.json();
    console.log(data);
    return data.entities || [];
  } catch (error) {
    console.error('❌ Failed to fetch services:', error);
    return [];
  }
}

/**
 * Send message to service
 */
async function sendServiceRequest(
  serviceAddress: Address,
  servicePublicKey: string,
  content: any
): Promise<ServiceRequest> {
  const requestId = uuidv4();
  // Encrypt content with service's public key
  const encryptedContent = encryptWithPublicKey(servicePublicKey, JSON.stringify(content));
  
  const message: ProtocolMessage = {
    id: requestId,
    sourceAddress: appAddress,
    destinationAddress: serviceAddress,
    messageType: 'request' as MessageType,
    content: encryptedContent,
    timestamp: new Date().toISOString()
  };
  console.log('Sending message:', message);

  const request: ServiceRequest = {
    requestId,
    serviceType: 'unknown',
    serviceAddress,
    content,
    status: 'sent',
    timestamp: new Date().toISOString()
  };

  try {

    const response = await fetch(`${REGISTRY_URL}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(message)
    });

    if (response.ok) {
      console.log(`✅ Message sent to registry: ${requestId}`);
      requests.push(request);
    } else {
      const error = await response.json();
      request.status = 'failed';
      request.response = error;
      console.error('❌ Message failed:', error);
    }
  } catch (error) {
    request.status = 'failed';
    request.response = { error: error instanceof Error ? error.message : 'Unknown error' };
    console.error('❌ Failed to send message:', error);
  }

  return request;
}

/**
 * Handle incoming responses
 */
app.post('/message', (req, res) => {
  try {
    const message: ProtocolMessage = req.body;

    // Verify destination
    if (message.destinationAddress.toLowerCase() !== appAddress.toLowerCase()) {
      return res.status(400).json({
        error: 'Message not intended for this application'
      });
    }

    // Handle response
    if (message.messageType === 'response' || message.messageType === 'error') {
      const request = requests.find(r => 
        r.serviceAddress.toLowerCase() === message.sourceAddress.toLowerCase()
      );

      if (request) {
        request.status = message.messageType === 'response' ? 'completed' : 'failed';
        request.response = message.content;
        
        console.log(`📨 Received ${message.messageType} from ${message.sourceAddress}`);
        console.log(`   Content:`, message.content);
      }

      return res.json({ success: true });
    }

    res.status(400).json({
      error: 'Unsupported message type'
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Internal server error'
    });
  }
});

/**
 * API: Send Token
 */
app.post('/api/send-token', async (req, res) => {
  try {
    const { toAddress, amount, tokenType } = req.body;

    // Get Token services
    const services = await getAvailableServices('token_transfer');
    if (services.length === 0) {
      return res.status(404).json({ error: 'No Token service available' });
    }

    const tokenService = services[0];
    const request = await sendServiceRequest(
      tokenService.address,
      tokenService.publicKey,
      { toAddress, amount, tokenType }
    );

    res.json({
      success: true,
      requestId: request.requestId,
      service: tokenService.address
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to send token'
    });
  }
});

/**
 * API: Send token transfer request to token service
 */
app.post('/api/transfer-tokens', async (req, res) => {
  try {
    const { to, amount, tokenType } = req.body;

    // Get token services
    const services = await getAvailableServices('token_transfer');
    if (services.length === 0) {
      return res.status(404).json({ error: 'No token transfer service available' });
    }

    const tokenService = services[0];
    const request = await sendServiceRequest(
      tokenService.address,
      tokenService.publicKey,
      { toAddress: to, amount, tokenType: tokenType || 'USDC' }
    );

    res.json({
      success: true,
      requestId: request.requestId,
      service: tokenService.address
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to send token'
    });
  }
});

/**
 * API: Process payment (transfer tokens + send SMS notification)
 */
app.post('/api/process-payment', async (req, res) => {
  try {
    const { recipient, amount, notificationPhone } = req.body;

    // First transfer tokens
    const tokenServices = await getAvailableServices('token_transfer');
    if (tokenServices.length === 0) {
      return res.status(404).json({ error: 'No token transfer service available' });
    }

    const tokenService = tokenServices[0];
    const transferRequest = await sendServiceRequest(
      tokenService.address,
      tokenService.publicKey,
      { toAddress: recipient, amount, tokenType: 'USDC' }
    );

    // Then send SMS notification
    const smsServices = await getAvailableServices('sms');
    let smsRequest;
    if (smsServices.length > 0) {
      const smsService = smsServices[0];
      smsRequest = await sendServiceRequest(
        smsService.address,
        smsService.publicKey,
        { phoneNumber: notificationPhone, message: `Payment of ${amount} tokens sent to ${recipient}` }
      );
    }

    res.json({
      success: true,
      transferRequestId: transferRequest.requestId,
      smsRequestId: smsRequest?.requestId,
      tokenService: tokenService.address
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to process payment'
    });
  }
});

/**
 * API: Get transactions (alias for /api/requests)
 */
app.get('/api/transactions', (req, res) => {
  res.json(requests);
});

/**
 * API: Get services
 */
app.get('/api/services', async (req, res) => {
  const { type } = req.query;
  const services = await getAvailableServices(type as string);
  res.json({ count: services.length, services });
});

/**
 * API: Get requests
 */
app.get('/api/requests', (req, res) => {
  res.json({ count: requests.length, requests });
});

/**
 * Health check
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    application: 'app-two',
    address: appAddress,
    requestsSent: requests.length,
    timestamp: new Date().toISOString()
  });
});

/**
 * Start server
 */
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   Application Two                      ║
║   Payment Service                      ║
║   Running on port ${PORT}                 ║
╚════════════════════════════════════════╝
  `);
  console.log(`🌐 API: http://localhost:${PORT}`);
  console.log(`📊 Health: http://localhost:${PORT}/health`);
  console.log(`💳 Send Token: POST http://localhost:${PORT}/api/send-token`);
  console.log('');

  // Register with registry
  setTimeout(() => registerWithRegistry(), 2000);
  
  // Ping registry periodically
  setInterval(() => pingRegistry(), 30000);
});
