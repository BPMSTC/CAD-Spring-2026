# IMDB Training App -- Frontend Architecture

## Overview

The frontend is an **Angular 21** single-page application built with standalone components, the modern `@angular/build:application` builder (Vite-powered), and Bootstrap 5 for styling. Its purpose is to teach students how to consume a third-party REST API, convert RxJS Observables to Promises for intuitive `async/await` control flow, and implement layered error handling that writes failures to a backend flat file.

## What Is a "Frontend"?

The **frontend** is the part of a web application that runs in the user's browser. When you visit a URL, the browser downloads HTML, CSS, and JavaScript files, then executes them locally. Everything the user sees and interacts with -- buttons, forms, tables, navigation -- is the frontend.

In a modern Single-Page Application (SPA) like this one, the browser downloads the app once, and all subsequent "page changes" happen without a full page reload. Angular handles this by swapping components in and out of a `<router-outlet>` while the URL in the address bar updates to match.

### How the Frontend Communicates with Backends

This app can talk to **two different** movie data backends, plus the logger backend:

| Backend | Base URL | Purpose | Data Path |
|---|---|---|---|
| **RapidAPI IMDB** (external) | `https://imdb236.p.rapidapi.com` | Movie data direct from API | Angular → RapidAPI |
| **MCP Bridge** (local) | `http://localhost:3001` | Movie data via MCP protocol | Angular → Bridge → MCP Server → RapidAPI |
| **Logger Backend** (local) | `http://localhost:3000` | Persisting error logs to a flat file | Angular → Logger |

The key feature: **the frontend doesn't know which movie backend it's using**. Through Dependency Injection and the Strategy Pattern, the same UI works with either data source. Swapping is a one-line change in `app.config.ts`.

## Technology Stack

| Layer | Technology | Version | Role |
|---|---|---|---|
| Framework | Angular (standalone components) | 21.x | Component architecture, dependency injection, routing |
| Language | TypeScript | ~5.9 | Type safety over JavaScript |
| HTTP | `@angular/common/http` (`HttpClient`) | 21.x | Sends HTTP requests, returns Observables |
| Reactive | RxJS (`lastValueFrom`) | ~7.8 | Converts Observables to Promises |
| Styling | Bootstrap | 5.x | Responsive layout, cards, tables, alerts, navbar |
| Build | `@angular/build` (Vite + esbuild) | 21.x | Development server, production bundling |
| Change Detection | Zone.js (`provideZoneChangeDetection`) | latest | Automatic UI updates when data changes |

## Application Structure

```
src/
├── main.ts                          # Bootstrap entry point
├── index.html                       # SPA shell with <app-root>
├── styles.css                       # Global styles (imports Bootstrap)
├── environments/
│   ├── environment.ts               # Production config (placeholder key)
│   └── environment.development.ts   # Dev config (active RapidAPI key)
└── app/
    ├── app.component.ts/html/css    # Root shell: navbar + <router-outlet>
    ├── app.config.ts                # DI providers, router, HTTP client
    ├── app.routes.ts                # Route definitions
    ├── services/
    │   ├── movie-data-source.ts     # Abstract class (DI contract)
    │   ├── imdb.service.ts          # Direct API implementation
    │   ├── imdb-mcp.service.ts      # MCP bridge implementation
    │   └── logger.service.ts        # POSTs errors to the Node backend
    └── components/
        ├── movie-search/            # Search by title (autocomplete) or genre
        ├── top-movies/              # Most popular movies listing
        ├── movie-details/           # Detail view (receives data via router state)
        └── log-viewer/              # Displays error logs fetched from backend
```

## Routing

| Path | Component | Behavior |
|---|---|---|
| `/` | (redirect) | Redirects to `/search` |
| `/search` | `MovieSearchComponent` | Title autocomplete + genre search |
| `/top-movies` | `TopMoviesComponent` | Loads most popular movies on init |
| `/details/:id` | `MovieDetailsComponent` | Displays movie passed via router navigation state |
| `/logs` | `LogViewerComponent` | Fetches and displays error log entries from the backend |

## Dependency Injection and the Strategy Pattern

This application demonstrates **Dependency Injection (DI)** and the **Strategy Pattern** through a swappable data source architecture. Students can see the same UI work with two completely different backend architectures without changing any component code.

### The Core Concept: Programming to an Interface

Components shouldn't care WHERE their data comes from -- only THAT it arrives. We define a contract (abstract class) and swap implementations:

```typescript
// The Contract: What every data source MUST do
export abstract class MovieDataSource {
  abstract searchMovies(query: string): Promise<any[]>;
  abstract getTopMovies(): Promise<any[]>;
  abstract searchByGenre(genre: string): Promise<any>;
}
```

### Two Implementations

| Implementation | How it works | Class |
|---|---|---|
| **Direct API** | Calls RapidAPI directly from browser | `ImdbService` |
| **Via MCP** | Calls local bridge (:3001) → MCP Server → RapidAPI | `ImdbMcpService` |

Both `extend MovieDataSource` and provide the same three methods with identical signatures.

### The Wiring: app.config.ts

```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    // Swap these lines to change data sources:
    { provide: MovieDataSource, useClass: ImdbService },        // Direct API
    // { provide: MovieDataSource, useClass: ImdbMcpService },    // MCP bridge
  ]
};
```

**What happens:**
1. When a component asks for `MovieDataSource`, Angular looks up what class to provide
2. It instantiates that class and injects it
3. The component calls methods on the injected instance
4. Different implementations, same component code

### Architecture Diagram: Two Data Paths

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           ANGULAR FRONTEND                                   │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐ │
│  │                     app.config.ts (DI Registry)                       │ │
│  │                                                                        │ │
│  │   ┌──────────────────────────────────────────────────────────────┐    │ │
│  │   │ { provide: MovieDataSource, useClass: ImdbService }          │    │ │
│  │   │                          │                                   │    │ │
│  │   │                          └───────→ ImdbService               │    │ │
│  │   │                                    (Direct API path)         │    │ │
│  │   └──────────────────────────────────────────────────────────────┘    │ │
│  │                               OR (swappable)                           │ │
│  │   ┌──────────────────────────────────────────────────────────────┐    │ │
│  │   │ { provide: MovieDataSource, useClass: ImdbMcpService }       │    │ │
│  │   │                          │                                   │    │ │
│  │   │                          └───────→ ImdbMcpService              │    │ │
│  │   │                                    (MCP path)                │    │ │
│  │   └──────────────────────────────────────────────────────────────┘    │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                   │                                          │
│                                   │ "I need movie data!"                      │
│                                   │                                          │
│  ┌────────────────────────────────▼────────────────────────────────────┐  │
│  │                MovieSearchComponent / TopMoviesComponent             │  │
│  │                                                                     │  │
│  │   constructor(private dataSource: MovieDataSource) { }            │  │
│  │                                                                     │  │
│  │   this.dataSource.searchMovies('batman')  // Don't care WHICH      │  │
│  │                                                                     │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                   │                                          │
└───────────────────────────────────┼──────────────────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
        ┌───────────▼──────────┐      ┌─────────────▼──────────┐
        │   DIRECT API PATH    │      │      MCP PATH          │
        │                      │      │                        │
        │  ImdbService calls   │      │  ImdbMcpService calls  │
        │  RapidAPI directly:  │      │  localhost:3001/api/mcp│
        │                      │      │                        │
        │  https://imdb236.    │      │           │            │
        │    p.rapidapi.com    │      │           ▼            │
        │                      │      │  ┌──────────────────┐   │
        └──────────────────────┘      │  │  MCP Bridge      │   │
                                      │  │  (Express)       │   │
                                      │  │  :3001           │   │
                                      │  └────────┬─────────┘   │
                                      │           │ stdio        │
                                      │           ▼              │
                                      │  ┌──────────────────┐     │
                                      │  │  MCP Server      │     │
                                      │  │  (Node.js stdio) │     │
                                      │  └────────┬─────────┘     │
                                      │           │ HTTP         │
                                      │           ▼              │
                                      │  ┌──────────────────┐     │
                                      │  │  RapidAPI IMDB   │     │
                                      │  └──────────────────┘     │
                                      └────────────────────────────┘
```

### Why This Matters

| Benefit | Explanation |
|---|---|
| **Testability** | Swap in `FakeMovieDataSource` for tests -- no real API calls |
| **Maintainability** | API changes? Update ONE service file, not every component |
| **Experimentation** | Try new backends (MCP, caching, GraphQL) without UI changes |
| **Learning** | Shows modern DI patterns used in React, Vue, Angular, Spring, etc. |

### Abstract Class vs Interface

We use an **abstract class** instead of a TypeScript interface because:

| Feature | Interface | Abstract Class |
|---------|-----------|----------------|
| Compile-time type checking | ✅ Yes | ✅ Yes |
| Runtime existence | ❌ No (erased) | ✅ Yes |
| Angular DI token | ❌ Can't inject | ✅ Can inject |

Angular needs something at runtime to use as the "lookup key" in its DI registry. Abstract classes are real objects; interfaces disappear after compilation.

### For More Details

See `dependency-injection-guide.md` for a complete beginner's walkthrough of DI, abstract classes, extends vs implements, and the Strategy Pattern.

## Connecting to the IMDB API (RapidAPI)

### Authentication

All requests to the IMDB236 API on RapidAPI require two headers for authentication plus a content-type header:

```
x-rapidapi-key:  <your key from environment.rapidApiKey>
x-rapidapi-host: imdb236.p.rapidapi.com
Content-Type:    application/json
```

These headers are constructed once in `ImdbService.getHeaders()` and passed to every `HttpClient.get()` call. The API key is stored in the environment files (`environment.ts` / `environment.development.ts`) and swapped at build time via `angular.json` `fileReplacements`.

### Converting Observables to Promises

Angular's `HttpClient` returns RxJS Observables by default. This app converts them to Promises using `lastValueFrom()` from RxJS, which enables clean `async/await` syntax:

```typescript
async searchMovies(query: string): Promise<any[]> {
  try {
    const url = `${this.baseUrl}/api/imdb/autocomplete?query=${encodeURIComponent(query)}`;
    const response = await lastValueFrom(this.http.get<any[]>(url, { headers: this.getHeaders() }));
    return response;
  } catch (error) {
    this.logger.logError(error);
    throw error;
  }
}
```

`lastValueFrom` subscribes to the Observable, waits for it to complete, and resolves with the last emitted value. If the Observable errors, the Promise rejects and execution drops into the `catch` block.

### API Endpoints (Direct API Path)

When using `ImdbService` (the default direct API path), the app calls three distinct endpoints on `https://imdb236.p.rapidapi.com`:

> **Note:** When using the MCP path (`ImdbMcpService`), calls go to `http://localhost:3001/api/mcp/*` instead, and the bridge forwards to these same endpoints.

#### 1. Autocomplete Search

```
GET /api/imdb/autocomplete?query={title}
```

- **Used by:** `ImdbService.searchMovies()`
- **Response:** Flat JSON array of movie objects
- **Each object contains:** `id`, `primaryTitle`, `originalTitle`, `description`, `primaryImage`, `startYear`, `genres`, `averageRating`, `numVotes`, `runtimeMinutes`, `contentRating`, `trailer`, `url`

#### 2. Most Popular Movies

```
GET /api/imdb/most-popular-movies
```

- **Used by:** `ImdbService.getTopMovies()`
- **Response:** Flat JSON array of movie objects (same shape as autocomplete)

#### 3. Search by Genre

```
GET /api/imdb/search?type=movie&genre={genre}&rows=20&sortOrder=DESC&sortField=numVotes
```

- **Used by:** `ImdbService.searchByGenre()`
- **Response:** Wrapped object: `{ rows: number, numFound: number, results: [...] }`
- The component extracts `response.results` to get the movie array

### Movie Details (Router State Pattern)

The IMDB236 API does not provide a single-title lookup endpoint. Instead, when a user clicks "View Details" on a movie card, the full movie object is passed through Angular's router navigation state:

```typescript
this.router.navigate(['/details', movie.id], { state: { movie } });
```

The `MovieDetailsComponent` reads this from `history.state` on initialization. If a user navigates directly to `/details/:id` via URL (without state), a fallback message is shown.

## Log Viewer Feature

The **Log Viewer** (`/logs`) provides a way to visualize the contents of the backend's `error.log` file directly in the browser. This completes the error-handling feedback loop -- students can trigger an error, then immediately see it appear in the log table without needing to open the file manually.

### How It Works

1. `LogViewerComponent` sends a `GET` request to `http://localhost:3000/api/logs`
2. The backend reads `logs/error.log`, parses each JSON line, and returns an array
3. The component reverses the array (newest first) and renders it in a Bootstrap table
4. Each row shows the timestamp, HTTP status code (with a color-coded badge), error message, and context
5. A **Refresh** button re-fetches logs; a **Clear All** button sends a `DELETE` request to truncate the file

### Connection to the Backend

This feature demonstrates the **read side** of the backend relationship. While `LoggerService` performs fire-and-forget writes (POST), `LogViewerComponent` performs awaited reads (GET) because the UI cannot render until the data arrives. The `DELETE` endpoint lets students reset state between experiments.

## Error Handling Architecture

Error handling follows a three-layer pattern:

```
┌─────────────────────────────────────────────────────────┐
│  Component Layer (UI)                                   │
│  try { await service.method() }                         │
│  catch { this.errorMessage = '...' }                    │
│  finally { this.isLoading = false }                     │
│  → Shows Bootstrap alert in template via @if            │
├─────────────────────────────────────────────────────────┤
│  Service Layer (ImdbService or ImdbMcpService)        │
│  try { await lastValueFrom(...) }                       │
│  catch { this.logger.logError(error); throw error; }  │
│  → Logs to backend, then re-throws for component        │
├─────────────────────────────────────────────────────────┤
│  Logger Layer (LoggerService → Node Backend)            │
│  POST http://localhost:3000/api/logs                    │
│  → Fire-and-forget; failures logged to console only     │
│  → Backend appends JSON to logs/error.log flat file     │
├─────────────────────────────────────────────────────────┤
│  Log Viewer (reads the result)                          │
│  GET http://localhost:3000/api/logs                     │
│  → Fetches all entries and renders in a table           │
│  → Closes the feedback loop for debugging               │
└─────────────────────────────────────────────────────────┘
```

Key design decisions:
- **Service re-throws** so the component can control UI state (error messages, loading spinners)
- **Logger is fire-and-forget** so a downed logger backend never blocks the user experience
- **`finally` blocks** guarantee loading spinners are dismissed regardless of success or failure
- **Template-level `@if` guards** prevent showing stale results alongside error messages

## Environment Configuration

| File | Used when | `production` | `rapidApiKey` |
|---|---|---|---|
| `environment.ts` | `ng build` (production default) | `true` | Placeholder |
| `environment.development.ts` | `ng serve` (dev default) | `false` | Active key |

The swap is configured in `angular.json` under `configurations.development.fileReplacements`.
