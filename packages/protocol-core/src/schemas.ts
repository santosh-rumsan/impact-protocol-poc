/**
 * JSON Schemas for protocol validation
 */

// Entity registration schema
export const entityRegistrationSchema = {
  $id: 'entity-registration',
  type: 'object',
  required: ['address', 'entityType', 'endpoint', 'acceptedTokens', 'publicKey'],
  properties: {
    address: {
      type: 'string',
      pattern: '^0x[a-fA-F0-9]{40}$',
      description: 'Ethereum address of the entity'
    },
    entityType: {
      type: 'string',
      enum: ['service', 'application'],
      description: 'Type of entity registering'
    },
    serviceType: {
      type: 'string',
      enum: ['sms', 'ivr', 'token_transfer', 'email', 'push_notification'],
      description: 'Type of service (required for service entities)'
    },
    endpoint: {
      type: 'string',
      format: 'uri',
      description: 'HTTP endpoint to receive messages'
    },
    serviceSchema: {
      type: 'object',
      description: 'JSON Schema for service-specific content validation'
    },
    acceptedTokens: {
      type: 'array',
      items: {
        type: 'string',
        pattern: '^0x[a-fA-F0-9]{40}$'
      },
      minItems: 1,
      description: 'List of accepted token addresses for payment'
    },
    publicKey: {
      type: 'string',
      description: 'Public key for message encryption'
    },
    metadata: {
      type: 'object',
      description: 'Additional metadata'
    }
  },
  if: {
    properties: { entityType: { const: 'service' } }
  },
  then: {
    required: ['address', 'entityType', 'serviceType', 'endpoint', 'acceptedTokens', 'publicKey']
  }
};

// Protocol message schema
export const protocolMessageSchema = {
  $id: 'protocol-message',
  type: 'object',
  required: ['id', 'sourceAddress', 'destinationAddress', 'messageType', 'content', 'timestamp'],
  properties: {
    id: {
      type: 'string',
      description: 'Unique message identifier'
    },
    sourceAddress: {
      type: 'string',
      pattern: '^0x[a-fA-F0-9]{40}$',
      description: 'Source entity address'
    },
    destinationAddress: {
      type: 'string',
      pattern: '^0x[a-fA-F0-9]{40}$',
      description: 'Destination entity address'
    },
    messageType: {
      type: 'string',
      enum: ['request', 'response', 'error', 'ping', 'pong'],
      description: 'Type of message'
    },
    content: {
      description: 'Message content (encrypted for sensitive data)'
    },
    schedule: {
      type: 'string',
      format: 'date-time',
      description: 'When to process the message'
    },
    metadata: {
      type: 'object',
      description: 'Additional message metadata'
    },
    timestamp: {
      type: 'string',
      format: 'date-time',
      description: 'Message creation timestamp'
    },
    signature: {
      type: 'string',
      description: 'Message signature for verification'
    }
  }
};

// SMS service content schema
export const smsServiceSchema = {
  $id: 'sms-service-content',
  type: 'object',
  required: ['phoneNumber', 'message'],
  properties: {
    phoneNumber: {
      type: 'string',
      pattern: '^\\+?[1-9]\\d{1,14}$',
      description: 'Phone number in E.164 format'
    },
    message: {
      type: 'string',
      maxLength: 1600,
      description: 'SMS message content'
    },
    sender: {
      type: 'string',
      description: 'Sender ID or phone number'
    }
  }
};

// IVR service content schema
export const ivrServiceSchema = {
  $id: 'ivr-service-content',
  type: 'object',
  required: ['phoneNumber', 'script'],
  properties: {
    phoneNumber: {
      type: 'string',
      pattern: '^\\+?[1-9]\\d{1,14}$',
      description: 'Phone number to call'
    },
    script: {
      type: 'array',
      items: {
        type: 'object',
        required: ['type', 'content'],
        properties: {
          type: {
            type: 'string',
            enum: ['speak', 'gather', 'play', 'redirect']
          },
          content: {
            type: 'string'
          },
          options: {
            type: 'object'
          }
        }
      },
      description: 'IVR call script'
    },
    callerId: {
      type: 'string',
      description: 'Caller ID to display'
    }
  }
};

// Token transfer service content schema
export const tokenTransferServiceSchema = {
  $id: 'token-transfer-service-content',
  type: 'object',
  required: ['tokenAddress', 'recipientAddress', 'amount'],
  properties: {
    tokenAddress: {
      type: 'string',
      pattern: '^0x[a-fA-F0-9]{40}$',
      description: 'Token contract address'
    },
    recipientAddress: {
      type: 'string',
      pattern: '^0x[a-fA-F0-9]{40}$',
      description: 'Recipient wallet address'
    },
    amount: {
      type: 'string',
      pattern: '^[0-9]+$',
      description: 'Amount to transfer (in wei)'
    },
    memo: {
      type: 'string',
      maxLength: 256,
      description: 'Optional transfer memo'
    }
  }
};
