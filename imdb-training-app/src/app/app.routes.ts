import { Routes } from '@angular/router';
import { MovieSearchComponent } from './components/movie-search/movie-search.component';
import { TopMoviesComponent } from './components/top-movies/top-movies.component';
import { MovieDetailsComponent } from './components/movie-details/movie-details.component';
import { LogViewerComponent } from './components/log-viewer/log-viewer.component';

export const routes: Routes = [
  { path: '', redirectTo: 'search', pathMatch: 'full' },
  { path: 'search', component: MovieSearchComponent },
  { path: 'top-movies', component: TopMoviesComponent },
  { path: 'details/:id', component: MovieDetailsComponent },
  { path: 'logs', component: LogViewerComponent }
];
