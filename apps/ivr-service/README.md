# IVR Service

Interactive Voice Response (IVR) service built with the Impact Protocol.

## Overview

IVR Service is a telephony service application that demonstrates how services can:
- Register with the Impact Protocol registry
- Receive and process service requests
- Execute IVR scripts (speak, gather, hangup actions)
- Send responses back through the protocol

## Features

- Register with the Impact Protocol registry
- Process IVR call requests with custom scripts
- Encrypt/decrypt protocol messages
- Store and track call records
- Handle errors and invalid requests gracefully

## Environment Variables

- `IVR_SERVICE_PORT` - Port to run the service on (default: 3002)
- `IVR_SERVICE_PRIVATE_KEY` - Private key for the service (auto-generated if not provided)
- `REGISTRY_URL` - URL of the Impact Protocol registry (default: http://localhost:3000)

## API Endpoints

### Receive Protocol Message

```bash
POST /message
Content-Type: application/json

{
  "id": "message-id",
  "sourceAddress": "0x...",
  "destinationAddress": "0x...",
  "messageType": "request",
  "content": "encrypted-content",
  "timestamp": "2024-01-30T12:00:00Z"
}
```

### Get Call Records

```bash
GET /records
```

### Get Stored Messages

```bash
GET /messages/stored
GET /messages/stored?disposition=completed
```

### Get Message Statistics

```bash
GET /messages/stats
```

### Health Check

```bash
GET /health
```

## IVR Script Format

```json
{
  "phoneNumber": "+1234567890",
  "callerId": "+9876543210",
  "script": [
    {
      "action": "speak",
      "text": "Welcome to Impact Protocol"
    },
    {
      "action": "gather",
      "prompt": "Press 1 for SMS, 2 for payments",
      "maxDigits": 1
    },
    {
      "action": "hangup"
    }
  ]
}
```

## Development

```bash
pnpm dev
```

## License

MIT
