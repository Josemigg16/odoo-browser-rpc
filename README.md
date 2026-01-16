# Odoo Browser RPC

A lightweight, modern Odoo JSON-RPC client designed for the browser (and Node.js/Bun compatible). supporting session handling and `call_kw`.

## Features
- 🚀 Lightweight and zero-dependency (uses native `fetch`).
- 🍪 Session ID management.
- ✨ Type-safe `call_kw` wrapper.
- 🔍 `web_search_read` helper for easy data fetching.
- 🛠 Built with TypeScript and Bun.

## Installation

```bash
npm install odoo-browser-rpc
# or
bun add odoo-browser-rpc
```

## Usage

### Basic Example

```typescript
import { OdooClient } from "odoo-browser-rpc";

const odoo = new OdooClient("http://localhost:8069");

// If running in browser against same origin, cookies are handled automatically.
// If not, or if you have the session_id from elsewhere:
odoo.setSessionId("your-session-id");

// Fetch users
const { records } = await odoo.webSearchRead("res.users", {
  domain: [["share", "=", false]],
  fields: ["name", "login", "email"],
  limit: 10
});

console.log(records);
```

### Advanced `call_kw`

```typescript
const result = await odoo.call("res.partner", "check_access_rights", [], {
  operation: "read",
  raise_exception: false
});
```

### Development

This project is built with [Bun](https://bun.sh).

```bash
# Install dependencies
bun install

# Run tests
bun test

# Build
bun run build
```

## License

MIT
