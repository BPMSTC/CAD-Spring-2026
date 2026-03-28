import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { routes } from './app.routes';
import { MovieDataSource } from './services/movie-data-source';
import { ImdbService } from './services/imdb.service';
// import { ImdbMcpService } from './services/imdb-mcp.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(),

    // ── Data source toggle ──
    // Swap which line is active to switch between direct API and MCP:
    { provide: MovieDataSource, useClass: ImdbService },        // Direct RapidAPI
    // { provide: MovieDataSource, useClass: ImdbMcpService },  // MCP bridge (port 3001)
  ]
};
