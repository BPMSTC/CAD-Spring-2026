# Logger Backend -- Architecture

## What Is a "Backend"?

In web development, the **backend** (also called the server side) is the part of an application that runs on a server rather than in the user's browser. It is responsible for things the browser cannot or should not do on its own:

- **Persisting data** -- writing to files, databases, or external storage. Browsers have limited, sandboxed storage (localStorage, IndexedDB) that is tied to a single user. A backend can write to the server's filesystem or a database that is shared, durable, and accessible to other systems.
- **Protecting secrets** -- API keys, database credentials, and encryption keys should never be shipped to the browser, where anyone can inspect them. A backend holds these secrets on the server and only exposes safe results to the client.
- **Running business logic that must be trusted** -- anything a user shouldn't be able to tamper with (pricing calculations, access control, audit logging) belongs on the backend.
- **Exposing an API** -- the backend defines HTTP endpoints (a REST API, in our case) that the frontend calls over the network. This separation means the frontend and backend can be developed, deployed, and scaled independently.

### How This Backend Fits the Pattern

This logger backend is a minimal but real example of a backend server. It:

1. **Listens on a network port** (3000) for incoming HTTP requests
2. **Exposes a REST API** with three endpoints (`POST`, `GET`, `DELETE` on `/api/logs`)
3. **Performs server-side I/O** that browsers cannot do -- appending to a persistent flat file on the filesystem
4. **Runs independently** from the frontend -- it can be started, stopped, and restarted without affecting the Angular app

In a production system, this backend would likely be replaced by a more robust solution (a database, a log aggregation service like Datadog or ELK, etc.), but the architectural pattern is the same: the frontend sends data to the backend over HTTP, and the backend persists it.

### Frontend vs. Backend -- Quick Reference

| Aspect | Frontend (Angular) | Backend (Express) |
|---|---|---|
| Runs in | The user's browser | A server (or your local machine during dev) |
| Language | TypeScript (compiled to JS) | JavaScript (Node.js) |
| Can access | DOM, browser APIs, HTTP calls | Filesystem, databases, network, OS APIs |
| Deployed as | Static files (HTML/CSS/JS) served by a web server | A running process (Node.js, Java, Python, etc.) |
| Security | Public -- users can view all code | Private -- code and secrets stay on the server |
| Communication | Sends HTTP requests to backend URLs | Receives HTTP requests and sends responses |

## Overview

The logger backend is a lightweight **Node.js + Express** HTTP server. It serves two purposes in this training application:

1. **Error persistence** -- receives error reports from the Angular frontend and appends them to a local flat file (`logs/error.log`)
2. **Log retrieval** -- serves those log entries back to the Angular frontend's Log Viewer page, completing a full read/write cycle that students can observe

## Technology Stack

| Layer | Technology | Version | Role |
|---|---|---|---|
| Runtime | Node.js | 18+ | Executes JavaScript outside the browser |
| Framework | Express | ^4.18 | Provides HTTP routing, middleware, request/response handling |
| Middleware | `cors` | latest | Allows cross-origin requests from the Angular dev server (port 4200 → 3000) |
| Middleware | `express.json()` | built-in | Parses incoming JSON request bodies into `req.body` |
| Storage | `fs` (Node built-in) | N/A | Reads and writes the flat log file |

### Why Express?

Express is the most widely-used HTTP framework for Node.js. It provides:

- **Routing** -- mapping HTTP methods and URL paths to handler functions (e.g., `app.post('/api/logs', handler)`)
- **Middleware** -- pluggable functions that process every request (CORS headers, JSON body parsing)
- **Minimal overhead** -- no database drivers, no ORM, no template engine required for a simple API

This makes it ideal for a training project: students see the raw HTTP request/response cycle without layers of abstraction hiding the mechanics.

### Why CORS?

The Angular dev server runs on `http://localhost:4200` and the backend runs on `http://localhost:3000`. Because these are different **origins** (different ports), the browser's Same-Origin Policy would normally block requests between them. The `cors` middleware adds the `Access-Control-Allow-Origin` header to every response, telling the browser it's safe to allow the cross-origin request.

## Project Structure

```
logger-backend/
├── package.json        # Dependencies: express, cors
├── server.js           # Entire server in a single file
├── documents/
│   └── architecture.md # This file
└── logs/
    └── error.log       # Created at runtime; one JSON object per line
```

## API Endpoints

### `POST /api/logs` -- Write an error entry

Receives error data from the Angular frontend's `LoggerService` and appends it to the log file.

**Request body** (JSON):

```json
{
  "message": "Http failure response for https://imdb236.p.rapidapi.com/...: 403 Forbidden",
  "status": 403,
  "context": "Training App HTTP Client",
  "timestamp": "2026-03-27T21:45:50.242Z"
}
```

**Processing:**

1. The server creates a log entry by spreading the request body and adding a server-side `timestamp`
2. The entry is serialized to a single JSON line (`JSON.stringify(entry) + '\n'`)
3. That line is appended to `logs/error.log` using `fs.appendFile`

**Responses:**

| Status | Body | Condition |
|---|---|---|
| `200` | `{ "message": "Log saved successfully" }` | Write succeeded |
| `500` | `{ "error": "Failed to write to log file" }` | `fs.appendFile` error |
| `500` | `{ "error": "Internal server error while processing log" }` | Unexpected exception |

### `GET /api/logs` -- Read all log entries

Reads the flat file, parses each JSON line, and returns the full array to the frontend Log Viewer.

**Processing:**

1. Reads `logs/error.log` as a UTF-8 string
2. Splits on newlines, filters empty lines, parses each line as JSON
3. Silently skips any malformed lines (defensive against manual file edits)
4. Returns the array; if the file doesn't exist yet, returns `[]`

**Responses:**

| Status | Body | Condition |
|---|---|---|
| `200` | `[ { ... }, { ... }, ... ]` | Success (may be empty array) |
| `500` | `{ "error": "Failed to read log file" }` | Filesystem read error |

### `DELETE /api/logs` -- Clear all log entries

Truncates the log file so students can reset between experiments.

**Responses:**

| Status | Body | Condition |
|---|---|---|
| `200` | `{ "message": "Logs cleared successfully" }` | Success |
| `500` | `{ "error": "Failed to clear log file" }` | Filesystem write error |

## Log File Format

The log file uses **JSON Lines** (`.jsonl`) format -- one complete JSON object per line:

```
{"timestamp":"2026-03-27T21:45:50.242Z","message":"Http failure response for .../autocomplete?query=jurassic: 403 Forbidden","status":403,"context":"Training App HTTP Client"}
{"timestamp":"2026-03-27T22:01:12.100Z","message":"Http failure response for .../most-popular-movies: 0 Unknown Error","status":0,"context":"Training App HTTP Client"}
```

This format is chosen because:
- Each line is independently parseable (no need to read the whole file to parse one entry)
- Appending new entries is a single `fs.appendFile` call with no file-level locking
- It's human-readable and easy to inspect with standard text tools

## Connection to the Frontend

```
Angular App (port 4200)                       Logger Backend (port 3000)
┌──────────────────────────┐                  ┌──────────────────────────┐
│                          │                  │                          │
│  ImdbService             │                  │  POST /api/logs          │
│    catch → logError() ───┼──── POST ───────>│    → fs.appendFile()     │
│                          │   (fire & forget)│    → logs/error.log      │
│                          │                  │                          │
│  LogViewerComponent      │                  │  GET /api/logs           │
│    loadLogs() ───────────┼──── GET ────────>│    → fs.readFile()       │
│    ← displays table ─────┼<── JSON array ──│    → parse lines         │
│                          │                  │                          │
│    clearLogs() ──────────┼──── DELETE ─────>│  DELETE /api/logs        │
│                          │                  │    → fs.writeFile('')    │
└──────────────────────────┘                  └──────────────────────────┘
```

Key characteristics:

- **CORS is enabled** via `app.use(cors())` so the Angular dev server on port 4200 can reach port 3000
- **Fire-and-forget for writes**: `LoggerService` subscribes to the POST Observable but does not `await` it; a downed backend never blocks the UI
- **Awaited for reads**: `LogViewerComponent` uses `await lastValueFrom(...)` on the GET call because the UI needs the data before rendering the table
- **No authentication**: this is a local-only training tool, not exposed to the internet

## Error Handling

The backend has two layers of error handling on the POST endpoint:

1. **`fs.appendFile` callback**: if the filesystem write fails (disk full, permissions), the callback sends a 500 response and logs the error to the server console
2. **Outer `try/catch`**: catches any unexpected synchronous errors (malformed body, etc.) and returns a generic 500

The GET and DELETE endpoints handle filesystem errors similarly, with the GET endpoint also gracefully handling a missing file (returns `[]` instead of 500).

Since the frontend uses fire-and-forget for POST, these error responses are only visible in the browser console and do not affect the user experience.

## How to Run

**Option 1 — One command (recommended):** From the project root, run `.\start-all.ps1`. This starts both the backend and frontend together.

**Option 2 — Manually:**

```bash
cd logger-backend
npm install
npm start
```

The server starts on **port 3000**. It should be started before the Angular app so that error logging works from the first request. If it is not running, the Angular app still functions normally -- error log POSTs fail silently in the browser console, and the Log Viewer page shows a "Could not reach the logger backend" message.

## Training Exercise

To verify the full error pipeline:

1. Start both servers (`.\start-all.ps1` from the project root, or start each manually)
3. Break the RapidAPI key in `environment.development.ts` (change a character)
4. Perform a search in the UI
5. Observe:
   - The UI shows a red Bootstrap alert ("Failed to load search results...")
   - The browser console shows the HTTP error
   - Navigate to the **Error Logs** tab in the navbar to see the logged entry with timestamp, status code, and message
   - Click **Clear All** to reset, fix the API key, and repeat
