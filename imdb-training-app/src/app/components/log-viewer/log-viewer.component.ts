import { Component, OnInit, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { DatePipe, JsonPipe } from '@angular/common';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'app-log-viewer',
  standalone: true,
  imports: [FormsModule, DatePipe, JsonPipe],
  templateUrl: './log-viewer.component.html',
  styleUrls: ['./log-viewer.component.css']
})
export class LogViewerComponent implements OnInit, OnDestroy {
  allLogs: any[] = [];
  filteredLogs: any[] = [];
  errorMessage = '';
  isLoading = false;

  searchText = '';
  statusFilter: 'all' | '4xx' | '5xx' | 'other' = 'all';

  autoRefresh = false;
  private pollInterval: ReturnType<typeof setInterval> | null = null;
  private readonly POLL_MS = 5000;
  lastPollTime: Date | null = null;

  backendOnline: boolean | null = null;

  expandedIndex: number | null = null;
  copiedIndex: number | null = null;
  copyTooltipText = 'Copy JSON';

  private logsUrl = 'http://localhost:3000/api/logs';

  constructor(private http: HttpClient) {}

  async ngOnInit() {
    await this.loadLogs();
  }

  ngOnDestroy() {
    this.stopPolling();
  }

  get totalErrors(): number {
    return this.allLogs.length;
  }

  get count4xx(): number {
    return this.allLogs.filter(l => l.status >= 400 && l.status < 500).length;
  }

  get count5xx(): number {
    return this.allLogs.filter(l => l.status >= 500).length;
  }

  get countOther(): number {
    return this.allLogs.filter(l => !l.status || l.status < 400 || (l.status >= 600)).length;
  }

  get latestErrorAge(): string {
    if (this.allLogs.length === 0) return '—';
    return this.relativeTime(this.allLogs[0].timestamp);
  }

  async loadLogs() {
    this.isLoading = true;
    this.errorMessage = '';
    try {
      const response = await lastValueFrom(this.http.get<any[]>(this.logsUrl));
      this.allLogs = response.reverse();
      this.backendOnline = true;
      this.lastPollTime = new Date();
      this.applyFilters();
    } catch (err: any) {
      console.error(err);
      this.backendOnline = false;
      this.errorMessage = 'Could not reach the logger backend. Is it running on port 3000?';
      this.allLogs = [];
      this.filteredLogs = [];
    } finally {
      this.isLoading = false;
    }
  }

  async clearLogs() {
    try {
      await lastValueFrom(this.http.delete(this.logsUrl));
      this.allLogs = [];
      this.filteredLogs = [];
      this.expandedIndex = null;
    } catch (err: any) {
      console.error(err);
      this.errorMessage = 'Failed to clear logs.';
    }
  }

  applyFilters() {
    let result = [...this.allLogs];

    if (this.statusFilter === '4xx') {
      result = result.filter(l => l.status >= 400 && l.status < 500);
    } else if (this.statusFilter === '5xx') {
      result = result.filter(l => l.status >= 500 && l.status < 600);
    } else if (this.statusFilter === 'other') {
      result = result.filter(l => !l.status || l.status < 400 || l.status >= 600);
    }

    if (this.searchText.trim()) {
      const term = this.searchText.toLowerCase();
      result = result.filter(l =>
        (l.message || '').toLowerCase().includes(term) ||
        (l.context || '').toLowerCase().includes(term) ||
        String(l.status || '').includes(term)
      );
    }

    this.filteredLogs = result;
    this.expandedIndex = null;
  }

  onSearchChange() {
    this.applyFilters();
  }

  onStatusFilterChange(filter: 'all' | '4xx' | '5xx' | 'other') {
    this.statusFilter = filter;
    this.applyFilters();
  }

  toggleAutoRefresh() {
    this.autoRefresh = !this.autoRefresh;
    if (this.autoRefresh) {
      this.startPolling();
    } else {
      this.stopPolling();
    }
  }

  private startPolling() {
    this.stopPolling();
    this.pollInterval = setInterval(() => this.loadLogs(), this.POLL_MS);
  }

  private stopPolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  toggleExpand(index: number) {
    this.expandedIndex = this.expandedIndex === index ? null : index;
  }

  async copyToClipboard(log: any, index: number) {
    try {
      await navigator.clipboard.writeText(JSON.stringify(log, null, 2));
      this.copiedIndex = index;
      setTimeout(() => { this.copiedIndex = null; }, 2000);
    } catch {
      console.error('Clipboard write failed');
    }
  }

  exportLogs() {
    const data = JSON.stringify(this.allLogs, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `error-logs-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  relativeTime(timestamp: string): string {
    if (!timestamp) return '—';
    const now = Date.now();
    const then = new Date(timestamp).getTime();
    const diffMs = now - then;

    if (diffMs < 0) return 'just now';

    const seconds = Math.floor(diffMs / 1000);
    if (seconds < 5) return 'just now';
    if (seconds < 60) return `${seconds}s ago`;

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }

  getStatusClass(status: number | null): string {
    if (!status) return 'badge-other';
    if (status >= 500) return 'badge-5xx';
    if (status >= 400) return 'badge-4xx';
    return 'badge-other';
  }

  getStatusIcon(status: number | null): string {
    if (!status) return '?';
    if (status >= 500) return '\u2716';
    if (status >= 400) return '\u26A0';
    return '\u2139';
  }
}
