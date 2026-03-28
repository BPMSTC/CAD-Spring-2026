import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  // Assuming the mini Node backend runs on port 3000 locally
  private logEndpoint = 'http://localhost:3000/api/logs';

  constructor(private http: HttpClient) {}

  logError(errorData: any): void {
    const payload = {
      message: errorData.message || 'An error occurred during API fetch',
      status: errorData.status || null,
      context: 'Training App HTTP Client',
      timestamp: new Date().toISOString()
    };

    // Fire and forget logging (subscribing to trigger request without awaiting response)
    this.http.post(this.logEndpoint, payload).subscribe({
      next: () => console.log('Successfully logged to backend flat file!'),
      error: (err) => console.error('Failed to reach Node backend logger:', err)
    });
  }
}
