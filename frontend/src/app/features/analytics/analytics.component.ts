import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { environment } from '@environments/environment';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
    MatTableModule,
    MatTabsModule
  ],
  template: `
    <div class="analytics-container">
      <mat-toolbar color="primary">
        <button mat-icon-button routerLink="/dashboard">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <span>Analytics & Reports</span>
        <span class="spacer"></span>
        <button mat-raised-button (click)="exportReport()">
          <mat-icon>download</mat-icon>
          Export Report
        </button>
      </mat-toolbar>

      <div class="analytics-content">
        <mat-tab-group>
          <mat-tab label="Overview">
            <div class="tab-content">
              <div class="metrics-grid">
                <mat-card class="metric-card">
                  <h3>Total Tickets</h3>
                  <p class="metric-value">{{ summary.totalTickets }}</p>
                  <p class="metric-change positive">+12% from last month</p>
                </mat-card>

                <mat-card class="metric-card">
                  <h3>Avg Resolution Time</h3>
                  <p class="metric-value">{{ summary.avgResolutionTime }}h</p>
                  <p class="metric-change negative">-8% from last month</p>
                </mat-card>

                <mat-card class="metric-card">
                  <h3>Customer Satisfaction</h3>
                  <p class="metric-value">{{ summary.customerSatisfaction }}%</p>
                  <p class="metric-change positive">+5% from last month</p>
                </mat-card>

                <mat-card class="metric-card">
                  <h3>AI Resolution Rate</h3>
                  <p class="metric-value">{{ summary.aiResolutionRate }}%</p>
                  <p class="metric-change positive">+15% from last month</p>
                </mat-card>
              </div>

              <mat-card class="chart-card">
                <h3>Ticket Trends (Last 30 Days)</h3>
                <div class="chart-placeholder">
                  <mat-icon>show_chart</mat-icon>
                  <p>Chart.js integration would display here</p>
                  <p class="small-text">Install npm packages to see live charts</p>
                </div>
              </mat-card>
            </div>
          </mat-tab>

          <mat-tab label="Agent Performance">
            <div class="tab-content">
              <mat-card>
                <h3>Top Performing Agents</h3>
                <table mat-table [dataSource]="agentPerformance">
                  <ng-container matColumnDef="agent">
                    <th mat-header-cell *matHeaderCellDef>Agent</th>
                    <td mat-cell *matCellDef="let agent">{{ agent.agentName }}</td>
                  </ng-container>

                  <ng-container matColumnDef="tickets">
                    <th mat-header-cell *matHeaderCellDef>Tickets Handled</th>
                    <td mat-cell *matCellDef="let agent">{{ agent.ticketsHandled }}</td>
                  </ng-container>

                  <ng-container matColumnDef="avgTime">
                    <th mat-header-cell *matHeaderCellDef>Avg Resolution Time</th>
                    <td mat-cell *matCellDef="let agent">{{ agent.avgResolutionTime }}h</td>
                  </ng-container>

                  <ng-container matColumnDef="rating">
                    <th mat-header-cell *matHeaderCellDef>Customer Rating</th>
                    <td mat-cell *matCellDef="let agent">
                      <span class="rating">
                        {{ agent.customerRating }}/5.0
                        <mat-icon class="star-icon">star</mat-icon>
                      </span>
                    </td>
                  </ng-container>

                  <tr mat-header-row *matHeaderRowDef="performanceColumns"></tr>
                  <tr mat-row *matRowDef="let row; columns: performanceColumns;"></tr>
                </table>
              </mat-card>
            </div>
          </mat-tab>

          <mat-tab label="AI Insights">
            <div class="tab-content">
              <div class="insights-grid">
                <mat-card>
                  <h3>AI Performance Metrics</h3>
                  <div class="insight-item">
                    <span class="insight-label">Automated Responses</span>
                    <span class="insight-value">{{ summary.aiResolutionRate }}%</span>
                  </div>
                  <div class="insight-item">
                    <span class="insight-label">Accuracy Rate</span>
                    <span class="insight-value">94.5%</span>
                  </div>
                  <div class="insight-item">
                    <span class="insight-label">Escalation Rate</span>
                    <span class="insight-value">12.3%</span>
                  </div>
                </mat-card>

                <mat-card>
                  <h3>Sentiment Analysis</h3>
                  <div class="insight-item">
                    <span class="insight-label">Positive</span>
                    <span class="insight-value positive">68%</span>
                  </div>
                  <div class="insight-item">
                    <span class="insight-label">Neutral</span>
                    <span class="insight-value">22%</span>
                  </div>
                  <div class="insight-item">
                    <span class="insight-label">Negative</span>
                    <span class="insight-value negative">10%</span>
                  </div>
                </mat-card>

                <mat-card>
                  <h3>Top Categories</h3>
                  <div class="insight-item">
                    <span class="insight-label">Account Issues</span>
                    <span class="insight-value">35%</span>
                  </div>
                  <div class="insight-item">
                    <span class="insight-label">Billing</span>
                    <span class="insight-value">28%</span>
                  </div>
                  <div class="insight-item">
                    <span class="insight-label">Technical Support</span>
                    <span class="insight-value">22%</span>
                  </div>
                </mat-card>
              </div>
            </div>
          </mat-tab>
        </mat-tab-group>
      </div>
    </div>
  `,
  styles: [`
    .analytics-container {
      height: 100vh;
      display: flex;
      flex-direction: column;
    }

    .spacer {
      flex: 1 1 auto;
    }

    .analytics-content {
      flex: 1;
      overflow-y: auto;
    }

    .tab-content {
      padding: 24px;
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 24px;
      margin-bottom: 24px;
    }

    .metric-card {
      padding: 24px;
    }

    .metric-card h3 {
      margin: 0 0 16px 0;
      color: #666;
      font-size: 14px;
      font-weight: 500;
    }

    .metric-value {
      font-size: 36px;
      font-weight: 600;
      margin: 0 0 8px 0;
      color: #333;
    }

    .metric-change {
      font-size: 14px;
      margin: 0;
    }

    .metric-change.positive {
      color: #4caf50;
    }

    .metric-change.negative {
      color: #f44336;
    }

    .chart-card {
      padding: 24px;
      margin-top: 24px;
    }

    .chart-card h3 {
      margin-top: 0;
    }

    .chart-placeholder {
      text-align: center;
      padding: 64px 24px;
      background-color: #f5f5f5;
      border-radius: 8px;
    }

    .chart-placeholder mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #999;
    }

    .chart-placeholder p {
      margin: 16px 0 0 0;
      color: #666;
    }

    .small-text {
      font-size: 12px;
      color: #999;
    }

    table {
      width: 100%;
    }

    .rating {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .star-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: #ffc107;
    }

    .insights-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 24px;
    }

    .insights-grid mat-card {
      padding: 24px;
    }

    .insights-grid h3 {
      margin: 0 0 24px 0;
      font-size: 18px;
    }

    .insight-item {
      display: flex;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid #e0e0e0;
    }

    .insight-item:last-child {
      border-bottom: none;
    }

    .insight-label {
      color: #666;
    }

    .insight-value {
      font-weight: 600;
      color: #333;
    }

    .insight-value.positive {
      color: #4caf50;
    }

    .insight-value.negative {
      color: #f44336;
    }
  `]
})
export class AnalyticsComponent implements OnInit {
  private http = inject(HttpClient);

  summary = {
    totalTickets: 1247,
    avgResolutionTime: 4.2,
    customerSatisfaction: 92,
    aiResolutionRate: 65
  };

  agentPerformance = [
    { agentName: 'John Doe', ticketsHandled: 156, avgResolutionTime: 3.8, customerRating: 4.8 },
    { agentName: 'Jane Smith', ticketsHandled: 142, avgResolutionTime: 4.2, customerRating: 4.6 },
    { agentName: 'Bob Johnson', ticketsHandled: 128, avgResolutionTime: 4.5, customerRating: 4.5 }
  ];

  performanceColumns = ['agent', 'tickets', 'avgTime', 'rating'];

  ngOnInit(): void {
    this.loadAnalytics();
  }

  loadAnalytics(): void {
    // In production, this would fetch real data from the backend
    this.http.get(`${environment.apiUrl}/analytics/summary`).subscribe({
      next: (data: any) => {
        this.summary = data;
      },
      error: (error) => {
        console.error('Failed to load analytics:', error);
      }
    });
  }

  exportReport(): void {
    console.log('Exporting report...');
    alert('Report export functionality would be implemented here');
  }
}

