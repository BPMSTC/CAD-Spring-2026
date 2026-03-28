import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { MovieDataSource } from '../../services/movie-data-source';

@Component({
  selector: 'app-movie-search',
  standalone: true,
  imports: [],
  templateUrl: './movie-search.component.html'
})
export class MovieSearchComponent {
  movies: any[] = [];
  errorMessage: string = '';
  isLoading: boolean = false;

  constructor(private imdbService: MovieDataSource, private router: Router) {}

  async onSearch(query: string) {
    if (!query) return;
    this.isLoading = true;
    this.errorMessage = '';
    
    try {
      this.movies = await this.imdbService.searchMovies(query);
    } catch (err: any) {
      console.error(err);
      this.errorMessage = 'Failed to load search results. Please check your API key and connection.';
      this.movies = [];
    } finally {
      this.isLoading = false;
    }
  }

  async onGenreSearch(genre: string) {
    if (!genre) return;
    this.isLoading = true;
    this.errorMessage = '';
    
    try {
      const response = await this.imdbService.searchByGenre(genre);
      this.movies = response.results || [];
    } catch (err: any) {
      console.error(err);
      this.errorMessage = 'Failed to load genre results. Please check your API key.';
      this.movies = [];
    } finally {
      this.isLoading = false;
    }
  }

  viewDetails(movie: any) {
    this.router.navigate(['/details', movie.id], { state: { movie } });
  }
}
