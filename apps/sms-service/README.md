# SMS Service Provider

Provides SMS sending capabilities through the Impact Protocol.

## Features

- Registers with central registry
- Processes encrypted SMS requests
- Returns delivery confirmations
- Tracks all sent messages

## Service Schema

```json
{
  "phoneNumber": "+1234567890",
  "message": "Your message here",
  "sender": "Optional sender ID"
}
```

## Running

```bash
# Default port 3001
pnpm dev

# Custom port
PORT=3001 pnpm dev
```

## Environment Variables

- `PORT`: Service port (default: 3001)
- `REGISTRY_URL`: Registry URL (default: http://localhost:3000)
