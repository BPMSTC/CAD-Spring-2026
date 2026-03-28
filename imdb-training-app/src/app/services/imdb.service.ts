import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { lastValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoggerService } from './logger.service';

@Injectable({
  providedIn: 'root'
})
export class ImdbService {
  private baseUrl = environment.imdbApiBaseUrl;

  constructor(
    private http: HttpClient,
    private logger: LoggerService
  ) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'x-rapidapi-key': environment.rapidApiKey,
      'x-rapidapi-host': 'imdb236.p.rapidapi.com',
      'Content-Type': 'application/json'
    });
  }

  // 1. Search for a Movie (autocomplete returns a flat array of rich results)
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

  // 2. Get Most Popular Movies
  async getTopMovies(): Promise<any[]> {
    try {
      const url = `${this.baseUrl}/api/imdb/most-popular-movies`;
      const response = await lastValueFrom(this.http.get<any[]>(url, { headers: this.getHeaders() }));
      return response;
    } catch (error) {
      this.logger.logError(error);
      throw error;
    }
  }

  // 3. Search by Genre (returns { rows, numFound, results })
  async searchByGenre(genre: string): Promise<any> {
    try {
      const url = `${this.baseUrl}/api/imdb/search?type=movie&genre=${encodeURIComponent(genre)}&rows=20&sortOrder=DESC&sortField=numVotes`;
      const response = await lastValueFrom(this.http.get<any>(url, { headers: this.getHeaders() }));
      return response;
    } catch (error) {
      this.logger.logError(error);
      throw error;
    }
  }
}
