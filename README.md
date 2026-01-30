# Impact Protocol - Proof of Concept

A comprehensive monorepo-based platform for managing services through a central registry with encrypted communication, featuring SMS, IVR (voice), and token transfer capabilities. Built with TypeScript, TanStack, and a modular architecture.

## Project Overview

The Impact Protocol POC is a decentralized service orchestration platform that enables secure, encrypted communication between multiple services through a central registry. It demonstrates:

- **Centralized Registry**: Service discovery and entity management
- **Message Queue**: Asynchronous message processing with retry logic
- **Encrypted Communication**: End-to-end encrypted requests between services
- **Multiple Services**: SMS, IVR (voice calls), token transfers, and custom applications
- **Web UI**: Interactive dashboard to monitor and test all services
- **Type-Safe**: Full TypeScript implementation with shared schemas

## Project Structure

```
impact-protocol-poc/
├── apps/                          # Application packages
│   ├── registry/                  # Central message hub and entity registry
│   ├── sms-service/               # SMS sending service
│   ├── ivr-service/               # Voice call service
│   ├── token-service/             # ERC20/ERC777 token transfer service
│   ├── app-one/                   # Sample app: Notifications (SMS + IVR)
│   ├── app-two/                   # Sample app: Payments (Tokens + SMS)
│   └── demo/                      # Interactive web UI for testing
├── packages/                      # Shared libraries
│   ├── protocol-core/             # Core types, schemas, and validators
│   ├── crypto-utils/              # Encryption/decryption utilities
│   ├── ui/                        # Shared UI components
│   ├── typescript-config/         # Shared TypeScript configurations
│   └── eslint-config/             # Shared ESLint configurations
└── turbo.json                     # Monorepo build configuration
```

## Architecture

### Services

**Registry (Hub)**
- Central message broker and service registry
- Manages entity registration and lookup
- Processes message queues with retry logic
- Health checks for all connected services
- Port: `3000`

**SMS Service**
- Handles SMS message delivery
- Manages SMS queue and logs
- Port: `3001`

**IVR Service**
- Manages voice calls and scripts
- Call queue and execution tracking
- Port: `3002`

**Token Service**
- ERC20/ERC777 token transfers
- Transaction history and verification
- Port: `3003`

**Applications**
- **App One** (Port `4001`): Sends SMS and voice notifications
- **App Two** (Port `4002`): Processes payments with tokens and SMS confirmations
- **Demo UI** (Port `9670`): Interactive web interface for testing all services

### Communication Flow

1. Applications register with the Registry
2. Services register with the Registry
3. Applications discover available services from Registry
4. Applications send encrypted requests to Services via Registry
5. Registry queues, validates, and routes messages
6. Services process messages and return responses
7. Applications receive responses through Registry

## Prerequisites

- **Node.js**: v18 or higher
- **pnpm**: v9.0.0 (package manager)
- **Terminal**: Bash or compatible shell (for shell scripts)

## Setup Instructions

### 1. Install Dependencies

```bash
pnpm install
```

This will install all dependencies for all packages in the monorepo.

### 2. Verify TypeScript Configuration

```bash
pnpm check-types
```

### 3. Build All Packages (Optional)

```bash
pnpm build
```

This builds all packages and prepares them for production.

## Running the Platform

### Quick Start (All Services)

Run all services simultaneously:

```bash
pnpm dev:all
```

Or use the provided startup script:

```bash
./start.sh
```

Services will be available at:
- Registry: http://localhost:3000
- SMS Service: http://localhost:3001
- IVR Service: http://localhost:3002
- Token Service: http://localhost:3003
- App One: http://localhost:4001
- App Two: http://localhost:4002
- Demo UI: http://localhost:9670

### Run Individual Services

```bash
# Run registry only
pnpm dev:registry

# Run SMS service only
pnpm dev:sms

# Run IVR service only
pnpm dev:ivr

# Run token service only
pnpm dev:token

# Run App One only
pnpm dev:app1

# Run App Two only
pnpm dev:app2

# Run Demo UI only
pnpm dev:demo
```

## Testing

### Automated Platform Test

Run the comprehensive test script that validates all services:

```bash
./test-platform.sh
```

This script will:
1. Wait for all services to be ready
2. Check registered entities in the registry
3. Test SMS service functionality
4. Test IVR service functionality
5. Test token transfer service
6. Verify end-to-end message flow

### Manual Testing

#### Using the Demo Web UI

1. Start all services: `pnpm dev:all`
2. Open http://localhost:9670 in your browser
3. Use the interactive dashboard to:
   - Monitor service health
   - View registered entities
   - Send SMS messages
   - Make voice calls
   - Transfer tokens
   - View request/response JSON

#### Using cURL

**Check Registry Health:**
```bash
curl http://localhost:3000/health
```

**Register an Entity:**
```bash
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{
    "address": "service-xyz",
    "entityType": "service",
    "serviceType": "sms"
  }'
```

**Send SMS (via App One):**
```bash
curl -X POST http://localhost:4001/api/send-sms \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+1234567890",
    "message": "Test message"
  }'
```

**Transfer Tokens (via Token Service):**
```bash
curl -X POST http://localhost:3003/transfer \
  -H "Content-Type: application/json" \
  -d '{
    "to": "0x...",
    "amount": "100",
    "tokenAddress": "0x..."
  }'
```

### Development Testing

**Run Linter:**
```bash
pnpm lint
```

**Check Types:**
```bash
pnpm check-types
```

**Format Code:**
```bash
pnpm format
```

## Key Features

- ✅ **Monorepo Architecture**: Multiple apps and services in a single repo
- ✅ **Full TypeScript**: Type-safe implementation throughout
- ✅ **Encrypted Communication**: End-to-end encryption for sensitive data
- ✅ **Message Queuing**: Reliable message delivery with retry logic
- ✅ **Service Discovery**: Dynamic service lookup through registry
- ✅ **Web Dashboard**: Real-time monitoring and testing interface
- ✅ **Modular Design**: Shared libraries and reusable components
- ✅ **Production Ready**: Error handling, validation, and logging

## Project Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev:all` | Start all services in parallel |
| `pnpm dev:registry` | Start registry service only |
| `pnpm dev:sms` | Start SMS service only |
| `pnpm dev:ivr` | Start IVR service only |
| `pnpm dev:token` | Start token service only |
| `pnpm dev:app1` | Start Application One only |
| `pnpm dev:app2` | Start Application Two only |
| `pnpm dev:demo` | Start demo Web UI only |
| `pnpm build` | Build all packages |
| `pnpm lint` | Run ESLint on all packages |
| `pnpm format` | Format code with Prettier |
| `pnpm check-types` | Verify TypeScript types |

## API Documentation

### Registry API

See [apps/registry/README.md](apps/registry/README.md) for detailed API endpoints.

### SMS Service API

See [apps/sms-service/README.md](apps/sms-service/README.md) for detailed API endpoints.

### IVR Service API

See [apps/ivr-service/README.md](apps/ivr-service/README.md) for detailed API endpoints.

### Token Service API

See [apps/token-service/README.md](apps/token-service/README.md) for detailed API endpoints.

### Application APIs

See [apps/app-one/README.md](apps/app-one/README.md) and [apps/app-two/README.md](apps/app-two/README.md).

## Shared Packages

- **protocol-core**: Types, schemas, and validation logic for the Impact Protocol
- **crypto-utils**: Encryption/decryption utilities for secure communication
- **ui**: Reusable UI components (buttons, cards, dialogs, etc.)
- **typescript-config**: Shared TypeScript compiler options
- **eslint-config**: Shared linting rules and configurations

## Technology Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.9+
- **Package Manager**: pnpm 9.0+
- **Monorepo Tool**: Turbo
- **Web Framework**: TanStack Start (for demo UI)
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **HTTP**: Express.js
- **Encryption**: Built-in crypto utilities

## Troubleshooting

### Port Already in Use

If you get "port already in use" errors:

```bash
# Find and kill the process using the port (macOS/Linux)
lsof -ti:3000 | xargs kill -9
lsof -ti:3001 | xargs kill -9
# etc...
```

### Dependencies Not Installing

```bash
# Clear pnpm cache and reinstall
pnpm store prune
rm -rf node_modules
pnpm install
```

### Services Not Starting

```bash
# Check Node version
node --version  # Should be v18+

# Check pnpm version
pnpm --version  # Should be 9.0+

# Verify all dependencies are installed
pnpm install

# Check for type errors
pnpm check-types
```

### Health Check Fails

Ensure all services have started:

```bash
# Give services time to start (30 seconds)
sleep 30

# Then run the test
./test-platform.sh
```

## Contributing

1. Install dependencies: `pnpm install`
2. Make changes to desired packages
3. Run type checking: `pnpm check-types`
4. Run linter: `pnpm lint`
5. Format code: `pnpm format`
6. Test changes: `./test-platform.sh`

## License

This is a proof of concept for the Impact Protocol platform.

## Support

For issues or questions:
1. Check the individual service README files
2. Review the test script for usage examples
3. Check the Demo UI for interactive examples

---

**Happy Testing!** 🚀
