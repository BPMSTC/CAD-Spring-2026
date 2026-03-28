import { Component, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-movie-details',
  standalone: true,
  imports: [RouterLink, DecimalPipe],
  templateUrl: './movie-details.component.html'
})
export class MovieDetailsComponent implements OnInit {
  movieDetails: any = null;
  errorMessage: string = '';

  constructor(private router: Router) {}

  ngOnInit() {
    const nav = this.router.getCurrentNavigation();
    this.movieDetails = nav?.extras?.state?.['movie'] ?? history.state?.['movie'];

    if (!this.movieDetails) {
      this.errorMessage = 'No movie data available. Please navigate here from a search result.';
    }
  }
}
