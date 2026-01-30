# Token Transfer Service

Blockchain token transfer service built with the Impact Protocol.

## Overview

Token Transfer Service is a payment/blockchain service application that demonstrates how services can:
- Register with the Impact Protocol registry
- Receive and process token transfer requests
- Handle encrypted protocol messages
- Send transaction confirmations back through the protocol

## Features

- Register with the Impact Protocol registry
- Process token transfer requests
- Support multiple token types (USDC, USDT, DAI, ETH)
- Encrypt/decrypt protocol messages
- Track transfer records with transaction hashes
- Store and manage protocol messages

## Environment Variables

- `TOKEN_SERVICE_PORT` - Port to run the service on (default: 3003)
- `TOKEN_SERVICE_PRIVATE_KEY` - Private key for the service (auto-generated if not provided)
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

### Get Transfer Records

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

## Token Transfer Request Format

```json
{
  "toAddress": "0x1234567890123456789012345678901234567890",
  "amount": "100.50",
  "tokenType": "USDC"
}
```

## Supported Token Types

- USDC (USD Coin)
- USDT (Tether)
- DAI (DAI Stablecoin)
- ETH (Ethereum)

## Development

```bash
pnpm dev
```

## License

MIT
