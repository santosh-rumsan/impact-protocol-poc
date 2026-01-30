# Impact Protocol Registry/Hub

Central registry and message queue manager for the Impact Protocol platform.

## Features

- Entity registration and management
- Message validation and routing
- Message queue with retry logic
- Periodic health checks for services
- High-throughput message processing

## API Endpoints

### Health Check
```
GET /health
```

### Register Entity
```
POST /register
Body: EntityRegistration
```

### Get Entity
```
GET /entities/:address
```

### Get All Entities
```
GET /entities?type=service&serviceType=sms
```

### Submit Message
```
POST /messages
Body: ProtocolMessage
```

### Queue Statistics
```
GET /queue/stats
```

## Running

```bash
pnpm dev
```
