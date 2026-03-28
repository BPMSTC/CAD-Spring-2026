import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { lastValueFrom } from 'rxjs';
import { LoggerService } from './logger.service';
import { MovieDataSource } from './movie-data-source';

@Injectable()
export class ImdbMcpService extends MovieDataSource {
  private bridgeUrl = 'http://localhost:3001/api/mcp';

  constructor(
    private http: HttpClient,
    private logger: LoggerService
  ) {
    super();
  }

  async searchMovies(query: string): Promise<any[]> {
    try {
      const url = `${this.bridgeUrl}/search?query=${encodeURIComponent(query)}`;
      const response = await lastValueFrom(this.http.get<any[]>(url));
      return response;
    } catch (error) {
      this.logger.logError(error);
      throw error;
    }
  }

  async getTopMovies(): Promise<any[]> {
    try {
      const url = `${this.bridgeUrl}/top-movies`;
      const response = await lastValueFrom(this.http.get<any[]>(url));
      return response;
    } catch (error) {
      this.logger.logError(error);
      throw error;
    }
  }

  async searchByGenre(genre: string): Promise<any> {
    try {
      const url = `${this.bridgeUrl}/search-genre?genre=${encodeURIComponent(genre)}`;
      const response = await lastValueFrom(this.http.get<any>(url));
      return response;
    } catch (error) {
      this.logger.logError(error);
      throw error;
    }
  }
}
