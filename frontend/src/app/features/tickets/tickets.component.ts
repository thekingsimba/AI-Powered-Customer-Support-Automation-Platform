import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snackbar';
import { AuthService } from '../../core/services/auth.service';
import { TicketService } from '../../core/services/ticket.service';
import { Ticket, TicketStatus, TicketPriority } from '../../core/models/interfaces';

@Component({
  selector: 'app-tickets',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
    MatTableModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDialogModule,
    MatSnackBarModule
  ],
  template: `
    <div class="tickets-container">
      <mat-toolbar color="primary">
        <button mat-icon-button routerLink="/dashboard">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <span>Ticket Management</span>
        <span class="spacer"></span>
        <button mat-raised-button (click)="createTicket()">
          <mat-icon>add</mat-icon>
          New Ticket
        </button>
      </mat-toolbar>

      <div class="tickets-content">
        <mat-card class="filter-card">
          <mat-card-content>
            <div class="filters">
              <mat-form-field appearance="outline">
                <mat-label>Search</mat-label>
                <input matInput placeholder="Search tickets..." [(ngModel)]="searchTerm">
                <mat-icon matPrefix>search</mat-icon>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Status</mat-label>
                <mat-select [(ngModel)]="filterStatus">
                  <mat-option value="">All</mat-option>
                  <mat-option value="open">Open</mat-option>
                  <mat-option value="in_progress">In Progress</mat-option>
                  <mat-option value="resolved">Resolved</mat-option>
                  <mat-option value="closed">Closed</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Priority</mat-label>
                <mat-select [(ngModel)]="filterPriority">
                  <mat-option value="">All</mat-option>
                  <mat-option value="low">Low</mat-option>
                  <mat-option value="medium">Medium</mat-option>
                  <mat-option value="high">High</mat-option>
                  <mat-option value="urgent">Urgent</mat-option>
                </mat-select>
              </mat-form-field>

              <button mat-raised-button color="primary" (click)="applyFilters()">
                <mat-icon>filter_list</mat-icon>
                Apply Filters
              </button>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card class="tickets-list-card">
          <table mat-table [dataSource]="tickets" class="tickets-table">
            <ng-container matColumnDef="id">
              <th mat-header-cell *matHeaderCellDef>ID</th>
              <td mat-cell *matCellDef="let ticket">{{ ticket.id.substring(0, 8) }}</td>
            </ng-container>

            <ng-container matColumnDef="subject">
              <th mat-header-cell *matHeaderCellDef>Subject</th>
              <td mat-cell *matCellDef="let ticket">{{ ticket.subject }}</td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let ticket">
                <mat-chip [class]="'status-' + ticket.status">
                  {{ ticket.status | uppercase }}
                </mat-chip>
              </td>
            </ng-container>

            <ng-container matColumnDef="priority">
              <th mat-header-cell *matHeaderCellDef>Priority</th>
              <td mat-cell *matCellDef="let ticket">
                <mat-chip [class]="'priority-' + ticket.priority">
                  {{ ticket.priority | uppercase }}
                </mat-chip>
              </td>
            </ng-container>

            <ng-container matColumnDef="category">
              <th mat-header-cell *matHeaderCellDef>Category</th>
              <td mat-cell *matCellDef="let ticket">{{ ticket.category || 'N/A' }}</td>
            </ng-container>

            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef>Created</th>
              <td mat-cell *matCellDef="let ticket">{{ ticket.createdAt | date: 'short' }}</td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>Actions</th>
              <td mat-cell *matCellDef="let ticket">
                <button mat-icon-button (click)="viewTicket(ticket)">
                  <mat-icon>visibility</mat-icon>
                </button>
                <button mat-icon-button (click)="deleteTicket(ticket)">
                  <mat-icon>delete</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
          </table>

          <div *ngIf="tickets.length === 0" class="no-tickets">
            <mat-icon>inbox</mat-icon>
            <p>No tickets found</p>
          </div>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .tickets-container {
      height: 100vh;
      display: flex;
      flex-direction: column;
    }

    .spacer {
      flex: 1 1 auto;
    }

    .tickets-content {
      padding: 24px;
      flex: 1;
      overflow-y: auto;
    }

    .filter-card {
      margin-bottom: 24px;
    }

    .filters {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
      align-items: center;
    }

    .filters mat-form-field {
      flex: 1;
      min-width: 200px;
    }

    .tickets-table {
      width: 100%;
    }

    .status-open { background-color: #2196f3; color: white; }
    .status-in_progress { background-color: #ff9800; color: white; }
    .status-resolved { background-color: #4caf50; color: white; }
    .status-closed { background-color: #9e9e9e; color: white; }

    .priority-low { background-color: #4caf50; color: white; }
    .priority-medium { background-color: #ff9800; color: white; }
    .priority-high { background-color: #ff5722; color: white; }
    .priority-urgent { background-color: #f44336; color: white; }

    mat-chip {
      font-size: 12px;
      height: 24px;
      padding: 0 8px;
    }

    .no-tickets {
      text-align: center;
      padding: 48px;
      color: #999;
    }

    .no-tickets mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      margin-bottom: 16px;
    }

    @media (max-width: 768px) {
      .filters {
        flex-direction: column;
      }

      .filters mat-form-field {
        width: 100%;
      }
    }
  `]
})
export class TicketsComponent implements OnInit {
  private ticketService = inject(TicketService);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);

  tickets: Ticket[] = [];
  displayedColumns = ['id', 'subject', 'status', 'priority', 'category', 'createdAt', 'actions'];
  searchTerm = '';
  filterStatus = '';
  filterPriority = '';

  ngOnInit(): void {
    this.loadTickets();
  }

  loadTickets(): void {
    const params: any = {};
    if (this.filterStatus) params.status = this.filterStatus;
    if (this.filterPriority) params.priority = this.filterPriority;
    if (this.searchTerm) params.search = this.searchTerm;

    this.ticketService.getTickets(params).subscribe({
      next: (response) => {
        this.tickets = response.data;
      },
      error: (error) => {
        this.snackBar.open('Failed to load tickets', 'Close', { duration: 3000 });
      }
    });
  }

  applyFilters(): void {
    this.loadTickets();
  }

  createTicket(): void {
    this.snackBar.open('Create ticket dialog would open here', 'Close', { duration: 3000 });
  }

  viewTicket(ticket: Ticket): void {
    this.snackBar.open(`Viewing ticket: ${ticket.subject}`, 'Close', { duration: 3000 });
  }

  deleteTicket(ticket: Ticket): void {
    if (confirm(`Are you sure you want to delete ticket: ${ticket.subject}?`)) {
      this.ticketService.deleteTicket(ticket.id).subscribe({
        next: () => {
          this.snackBar.open('Ticket deleted successfully', 'Close', { duration: 3000 });
          this.loadTickets();
        },
        error: () => {
          this.snackBar.open('Failed to delete ticket', 'Close', { duration: 3000 });
        }
      });
    }
  }
}

