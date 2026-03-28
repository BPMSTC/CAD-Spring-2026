# Angular IMDB API Training Example

This solution demonstrates API consumption, error handling, and the **Model Context Protocol (MCP)** in a modern Angular application. It features a swappable data source architecture using Angular's dependency injection.

## Project Components

| Folder | Purpose | Port |
|---|---|---|
| **`imdb-training-app/`** | Angular 21 frontend (Standalone Components, `@if`/`@for`, async/await) | 4200 |
| **`logger-backend/`** | Express server for error log persistence (flat file) | 3000 |
| **`mcp-imdb-server/`** | MCP server wrapping the IMDB API as tools (stdio transport) | — |
| **`mcp-bridge/`** | Express bridge that connects Angular to the MCP server via REST | 3001 |

## Quick Start

### Direct API mode (default)

```powershell
.\start-all.ps1
```

This starts the logger backend and Angular frontend. The frontend calls the RapidAPI IMDB endpoint directly.

### MCP mode

```powershell
.\start-all.ps1 -mcp
```

This additionally starts the MCP bridge server. Then, swap one line in `app.config.ts`:

```typescript
// { provide: MovieDataSource, useClass: ImdbService },        // Direct RapidAPI
{ provide: MovieDataSource, useClass: ImdbMcpService },         // MCP bridge
```

The **same UI** now gets its data through: Angular → MCP Bridge → MCP Server → IMDB API.

### MCP in Cursor

The MCP server is also registered in `.cursor/mcp.json`, so Cursor's AI agent can use the `search_movies`, `get_top_movies`, and `search_by_genre` tools directly in chat.

## Architecture: Two Data Paths

```
                          ┌──── Direct API mode ────┐
                          │                         │
Angular Frontend ─────────┤                         ├──── RapidAPI IMDB
(MovieDataSource DI)      │                         │
                          │         MCP mode         │
                          │            │             │
                          │     MCP Bridge (:3001)   │
                          │            │             │
                          │     MCP Server (stdio)   │
                          └────────────┴─────────────┘
```

Both paths return the same data shape. Components inject the abstract `MovieDataSource` class and never know which implementation is active -- this is the **Strategy Pattern** via dependency injection.

## Manual Setup

If you prefer starting servers individually:

1. **Terminal 1 — Logger Backend**
   ```powershell
   cd logger-backend
   npm install && npm start
   ```

2. **Terminal 2 — MCP Bridge** (only for MCP mode)
   ```powershell
   cd mcp-bridge
   npm install
   $env:RAPIDAPI_KEY="your-key-here"
   npm start
   ```

3. **Terminal 3 — Angular Frontend**
   ```powershell
   cd imdb-training-app
   npm install && npm start
   ```

## Configuration

The RapidAPI key is stored in `imdb-training-app/src/environments/environment.development.ts`. The MCP server reads it from the `RAPIDAPI_KEY` environment variable (set in `.cursor/mcp.json` and by `start-all.ps1`).

## How to Use This for Training

### Lesson 1: API Consumption & Error Handling

1. Review `src/app/services/imdb.service.ts` — `lastValueFrom` bridges Observables to Promises for `async/await`
2. Have students **break their API key** and observe: UI shows a red alert, error gets logged to `logger-backend/logs/error.log`, and the **Error Logs** dashboard page shows the entry

### Lesson 2: Dependency Injection & Strategy Pattern

1. Show students the abstract `MovieDataSource` class and the two implementations (`ImdbService` vs `ImdbMcpService`)
2. Swap the provider in `app.config.ts` — the UI works identically with no component changes
3. Discuss why this pattern matters: testability, swappable backends, separation of concerns

### Lesson 3: Model Context Protocol (MCP)

1. Walk through `mcp-imdb-server/server.js` — how tools are defined with schemas
2. Walk through `mcp-bridge/server.js` — how an MCP client spawns and communicates with the server
3. Show Cursor using the MCP tools directly in chat (e.g., "Search IMDB for Batman")

## Project Structure

```
cadapispring26/
├── start-all.ps1                  # Launcher (-mcp flag for MCP mode)
├── README.md
├── .cursor/mcp.json               # Registers MCP server for Cursor
├── imdb-training-app/             # Angular 21 frontend
│   ├── documents/architecture.md
│   └── src/app/
│       ├── services/
│       │   ├── movie-data-source.ts   # Abstract DI token
│       │   ├── imdb.service.ts        # Direct API implementation
│       │   ├── imdb-mcp.service.ts    # MCP bridge implementation
│       │   └── logger.service.ts      # Error logger
│       └── components/                # Movie search, top movies, details, log viewer
├── logger-backend/                # Express error log server
├── mcp-imdb-server/               # MCP server (IMDB tools via stdio)
└── mcp-bridge/                    # Express REST ↔ MCP bridge
```

## Architecture Documentation

- [Frontend Architecture](imdb-training-app/documents/architecture.md) — Components, API connection, DI pattern, error handling
- [Backend Architecture](logger-backend/documents/architecture.md) — What a "backend" is, Express endpoints, log format
