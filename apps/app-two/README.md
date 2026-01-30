# Application Two

Payment processing application built with the Impact Protocol.

## Overview

Application Two is a payment service application that demonstrates how applications can:
- Register with the Impact Protocol registry
- Request token transfer services
- Handle service responses and errors

## Features

- Register with the Impact Protocol registry
- Request token transfers from token services
- Encrypt/decrypt messages using cryptographic keys
- Handle asynchronous service responses

## Environment Variables

- `APP_TWO_PORT` - Port to run the service on (default: 4002)
- `APP_TWO_PRIVATE_KEY` - Private key for the application (auto-generated if not provided)

## API Endpoints

### Send Token Transfer

```bash
POST /api/send-token
Content-Type: application/json

{
  "toAddress": "0x...",
  "amount": "100.00",
  "tokenType": "USDC"
}
```

### Get Services

```bash
GET /api/services?type=token_transfer
```

### Get Requests

```bash
GET /api/requests
```

### Health Check

```bash
GET /health
```

## Development

```bash
pnpm dev
```

## License

MIT
