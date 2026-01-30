# Application One - Notification Service

Sample application that uses SMS and IVR services through the Impact Protocol.

## Features

- Registers with central registry
- Discovers available services
- Sends encrypted requests to services
- Receives and processes responses

## API Endpoints

### Send SMS
```bash
POST /api/send-sms
Content-Type: application/json

{
  "phoneNumber": "+1234567890",
  "message": "Hello from Impact Protocol!"
}
```

### Make IVR Call
```bash
POST /api/make-call
Content-Type: application/json

{
  "phoneNumber": "+1234567890",
  "script": [
    { "type": "speak", "content": "Welcome!" }
  ],
  "callerId": "+0987654321"
}
```

### Get Available Services
```bash
GET /api/services?type=sms
```

### Get Request History
```bash
GET /api/requests
```

## Running

```bash
# Default port 4001
pnpm dev

# Custom port
PORT=4001 pnpm dev
```

## Environment Variables

- `PORT`: Application port (default: 4001)
- `REGISTRY_URL`: Registry URL (default: http://localhost:3000)
