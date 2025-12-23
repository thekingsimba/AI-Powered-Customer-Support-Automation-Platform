import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatGridListModule } from '@angular/material/grid-list';
import { AuthService } from '../../core/services/auth.service';
import { TicketService } from '../../core/services/ticket.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatGridListModule
  ],
  template: `
    <div class="dashboard-container">
      <mat-toolbar color="primary">
        <span>AI Support Platform</span>
        <span class="spacer"></span>
        <button mat-button routerLink="/dashboard">
          <mat-icon>dashboard</mat-icon>
          Dashboard
        </button>
        <button mat-button routerLink="/tickets">
          <mat-icon>confirmation_number</mat-icon>
          Tickets
        </button>
        <button mat-button routerLink="/chat">
          <mat-icon>chat</mat-icon>
          Chat
        </button>
        <button mat-button routerLink="/analytics">
          <mat-icon>analytics</mat-icon>
          Analytics
        </button>
        <button mat-button (click)="logout()">
          <mat-icon>logout</mat-icon>
          Logout
        </button>
      </mat-toolbar>

      <div class="dashboard-content">
        <h1>Welcome, {{ currentUser?.firstName }}!</h1>
        
        <div class="metrics-grid">
          <mat-card class="metric-card">
            <mat-card-header>
              <mat-icon class="metric-icon primary">confirmation_number</mat-icon>
              <mat-card-title>Total Tickets</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <h2 class="metric-value">{{ stats.totalTickets || 0 }}</h2>
              <p class="metric-subtitle">All time tickets</p>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-header>
              <mat-icon class="metric-icon accent">pending</mat-icon>
              <mat-card-title>Open Tickets</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <h2 class="metric-value">{{ stats.openTickets || 0 }}</h2>
              <p class="metric-subtitle">Awaiting response</p>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-header>
              <mat-icon class="metric-icon success">check_circle</mat-icon>
              <mat-card-title>Resolved</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <h2 class="metric-value">{{ stats.resolvedTickets || 0 }}</h2>
              <p class="metric-subtitle">Successfully closed</p>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-header>
              <mat-icon class="metric-icon warn">smart_toy</mat-icon>
              <mat-card-title>AI Resolution Rate</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <h2 class="metric-value">{{ stats.aiResolutionRate || 0 }}%</h2>
              <p class="metric-subtitle">Automated responses</p>
            </mat-card-content>
          </mat-card>
        </div>

        <div class="actions-section">
          <mat-card>
            <mat-card-header>
              <mat-card-title>Quick Actions</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <button mat-raised-button color="primary" routerLink="/tickets">
                <mat-icon>add</mat-icon>
                Create New Ticket
              </button>
              <button mat-raised-button color="accent" routerLink="/chat" class="ml-1">
                <mat-icon>chat</mat-icon>
                Start Chat
              </button>
              <button mat-raised-button routerLink="/analytics" class="ml-1">
                <mat-icon>analytics</mat-icon>
                View Reports
              </button>
            </mat-card-content>
          </mat-card>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      height: 100vh;
      display: flex;
      flex-direction: column;
    }

    .spacer {
      flex: 1 1 auto;
    }

    .dashboard-content {
      padding: 24px;
      flex: 1;
      overflow-y: auto;
    }

    h1 {
      margin-bottom: 32px;
      color: #333;
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 24px;
      margin-bottom: 32px;
    }

    .metric-card {
      padding: 16px;
    }

    mat-card-header {
      display: flex;
      align-items: center;
      margin-bottom: 16px;
    }

    .metric-icon {
      font-size: 32px;
      width: 32px;
      height: 32px;
      margin-right: 12px;
    }

    .metric-icon.primary { color: #3f51b5; }
    .metric-icon.accent { color: #ff4081; }
    .metric-icon.success { color: #4caf50; }
    .metric-icon.warn { color: #ff9800; }

    .metric-value {
      font-size: 36px;
      font-weight: 600;
      margin: 0;
      color: #333;
    }

    .metric-subtitle {
      color: #666;
      margin: 8px 0 0 0;
      font-size: 14px;
    }

    .actions-section {
      margin-top: 32px;
    }

    .actions-section button {
      margin-right: 12px;
      margin-bottom: 12px;
    }

    @media (max-width: 600px) {
      .metrics-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private ticketService = inject(TicketService);

  currentUser = this.authService.getCurrentUser();
  stats = {
    totalTickets: 0,
    openTickets: 0,
    resolvedTickets: 0,
    aiResolutionRate: 0
  };

  ngOnInit(): void {
    this.loadStatistics();
  }

  loadStatistics(): void {
    this.ticketService.getStatistics().subscribe({
      next: (data) => {
        this.stats = data;
      },
      error: (error) => {
        console.error('Failed to load statistics:', error);
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }
}

