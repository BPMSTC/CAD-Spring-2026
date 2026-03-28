# IMDB Training App -- Frontend Architecture

## Overview

The frontend is an **Angular 21** single-page application built with standalone components, the modern `@angular/build:application` builder (Vite-powered), and Bootstrap 5 for styling. Its purpose is to teach students how to consume a third-party REST API, convert RxJS Observables to Promises for intuitive `async/await` control flow, and implement layered error handling that writes failures to a backend flat file.

## What Is a "Frontend"?

The **frontend** is the part of a web application that runs in the user's browser. When you visit a URL, the browser downloads HTML, CSS, and JavaScript files, then executes them locally. Everything the user sees and interacts with -- buttons, forms, tables, navigation -- is the frontend.

In a modern Single-Page Application (SPA) like this one, the browser downloads the app once, and all subsequent "page changes" happen without a full page reload. Angular handles this by swapping components in and out of a `<router-outlet>` while the URL in the address bar updates to match.

### How the Frontend Communicates with Backends

This app talks to **two** backend services over HTTP:

| Backend | Base URL | Purpose |
|---|---|---|
| **RapidAPI IMDB** (external) | `https://imdb236.p.rapidapi.com` | Movie data -- search, popular movies, genre search |
| **Logger Backend** (local) | `http://localhost:3000` | Persisting error logs to a flat file, reading them back |

The frontend never accesses a database or a filesystem directly. It sends HTTP requests and receives JSON responses -- this is the fundamental pattern of client-server web architecture. The RapidAPI service is a third-party cloud API; the logger backend is a simple Express server we control locally. From Angular's perspective, both are just HTTP endpoints.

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
    ├── app.config.ts                # provideRouter, provideHttpClient, provideZoneChangeDetection
    ├── app.routes.ts                # Route definitions
    ├── services/
    │   ├── imdb.service.ts          # All RapidAPI HTTP calls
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

### API Endpoints

The app calls three distinct endpoints on `https://imdb236.p.rapidapi.com`, each with a different response shape:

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
│  Service Layer (ImdbService)                            │
│  try { await lastValueFrom(...) }                       │
│  catch { this.logger.logError(error); throw error; }    │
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
