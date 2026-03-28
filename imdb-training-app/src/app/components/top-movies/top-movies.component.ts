import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ImdbService } from '../../services/imdb.service';

@Component({
  selector: 'app-top-movies',
  standalone: true,
  imports: [],
  templateUrl: './top-movies.component.html'
})
export class TopMoviesComponent implements OnInit {
  movies: any[] = [];
  errorMessage: string = '';
  isLoading: boolean = false;

  constructor(private imdbService: ImdbService, private router: Router) {}

  async ngOnInit() {
    this.isLoading = true;
    try {
      this.movies = await this.imdbService.getTopMovies();
    } catch (err: any) {
      console.error(err);
      this.errorMessage = 'Failed to load top movies. Has the RapidAPI key been entered in environment.ts?';
    } finally {
      this.isLoading = false;
    }
  }

  viewDetails(movie: any) {
    this.router.navigate(['/details', movie.id], { state: { movie } });
  }
}
