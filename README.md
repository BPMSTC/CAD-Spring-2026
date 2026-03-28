# Angular IMDB API Training Example

This solution contains two components that work together to demonstrate API consumption and error handling in a modern Angular application:

1. **`imdb-training-app/`** — An Angular 21 client application using Standalone Components, the new control flow syntax (`@if`, `@for`), and async/await with RxJS streams converted to Promises for clear `try...catch` logic.
2. **`logger-backend/`** — A Node.js backend using Express that provides endpoints for the Angular application to POST errors to, read them back, and clear them. Errors are persisted to a local flat file (`logs/error.log`).

## Quick Start (one command)

From the project root, run:

```powershell
.\start-all.ps1
```

This single script will:
- Install dependencies for both projects (if not already installed)
- Start the **logger backend** on `http://localhost:3000`
- Start the **Angular frontend** on `http://localhost:4200`
- Stop both when you press `Ctrl+C`

## Manual Setup (two terminals)

If you prefer starting each server individually:

1. **Terminal 1 — Backend**
   ```powershell
   cd logger-backend
   npm install
   npm start
   ```
   This starts the Express server on port 3000 that handles error log persistence.

2. **Terminal 2 — Frontend**
   ```powershell
   cd imdb-training-app
   npm install
   npm start
   ```
   This starts the Angular dev server on port 4200.

3. Open `http://localhost:4200` in your browser.

## Configuration

The RapidAPI key is stored in `imdb-training-app/src/environments/environment.development.ts`. Students can replace this with their own key if needed.

## How to Use This for Training

To teach students the `try...catch` functionality combined with the logger pattern:

1. Have them review `src/app/services/imdb.service.ts`. Point out how `lastValueFrom` bridges HttpClient Observables natively to Promises. This ensures execution suspends at the `await` statement.
2. If `await` fails (e.g. they typed in the wrong API key, or disconnected from Wi-Fi), execution drops into the `catch` block.
3. In the `catch` block, it calls the `LoggerService`, which POSTs to the local Node backend.
4. Have the students **break their API key on purpose** to test the exception handling! They will see:
   - The UI gracefully fails, showing a red Bootstrap alert
   - A new entry appears inside `logger-backend/logs/error.log`
   - The **Error Logs** page in the navbar shows the logged entry with timestamp, status code, and message in a dark-themed console dashboard

## Project Structure

```
cadapispring26/
├── start-all.ps1                  # One-command launcher for both servers
├── README.md                      # This file
├── imdb-training-app/             # Angular 21 frontend
│   ├── documents/architecture.md  # Frontend architecture documentation
│   └── src/
│       ├── app/components/        # Movie search, top movies, details, log viewer
│       ├── app/services/          # IMDB API service, logger service
│       └── environments/          # API key configuration
└── logger-backend/                # Express backend
    ├── documents/architecture.md  # Backend architecture documentation
    ├── server.js                  # All endpoints in one file
    └── logs/error.log             # Created at runtime
```

## Architecture Documentation

Detailed architecture docs are available in each project's `documents/` folder:
- [Frontend Architecture](imdb-training-app/documents/architecture.md) — Angular components, API connection, error handling layers
- [Backend Architecture](logger-backend/documents/architecture.md) — What a "backend" is, Express endpoints, log file format, frontend/backend relationship
