/**
 * Abstract base class defining the contract for all movie data providers.
 *
 * Angular's DI system cannot inject plain TypeScript interfaces, but it can
 * inject abstract classes. Components inject this token and receive whichever
 * concrete implementation is registered in app.config.ts:
 *
 *   { provide: MovieDataSource, useClass: ImdbService }       // Direct API
 *   { provide: MovieDataSource, useClass: ImdbMcpService }    // MCP bridge
 */
export abstract class MovieDataSource {
  abstract searchMovies(query: string): Promise<any[]>;
  abstract getTopMovies(): Promise<any[]>;
  abstract searchByGenre(genre: string): Promise<any>;
}
