import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@environments/environment';
import {
  Ticket,
  CreateTicketDto,
  PaginatedResponse,
  TicketStatus,
  Message,
  AIResponse
} from '../models/interfaces';

@Injectable({
  providedIn: 'root'
})
export class TicketService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/tickets`;

  /**
   * Get all tickets with optional filters
   */
  getTickets(params?: {
    page?: number;
    limit?: number;
    status?: TicketStatus;
    priority?: string;
    search?: string;
  }): Observable<PaginatedResponse<Ticket>> {
    let httpParams = new HttpParams();
    
    if (params) {
      Object.keys(params).forEach(key => {
        const value = params[key as keyof typeof params];
        if (value !== undefined) {
          httpParams = httpParams.set(key, value.toString());
        }
      });
    }

    return this.http.get<PaginatedResponse<Ticket>>(this.apiUrl, {
      params: httpParams
    });
  }

  /**
   * Get ticket by ID
   */
  getTicketById(id: string): Observable<Ticket> {
    return this.http.get<Ticket>(`${this.apiUrl}/${id}`);
  }

  /**
   * Create new ticket
   */
  createTicket(ticket: CreateTicketDto): Observable<Ticket> {
    return this.http.post<Ticket>(this.apiUrl, ticket);
  }

  /**
   * Update ticket status
   */
  updateStatus(id: string, status: TicketStatus): Observable<Ticket> {
    return this.http.patch<Ticket>(`${this.apiUrl}/${id}/status`, { status });
  }

  /**
   * Assign ticket to agent
   */
  assignTicket(id: string, agentId: string): Observable<Ticket> {
    return this.http.patch<Ticket>(`${this.apiUrl}/${id}/assign`, { agentId });
  }

  /**
   * Get ticket messages
   */
  getMessages(ticketId: string): Observable<Message[]> {
    return this.http.get<Message[]>(`${this.apiUrl}/${ticketId}/messages`);
  }

  /**
   * Add message to ticket
   */
  addMessage(ticketId: string, content: string): Observable<Message> {
    return this.http.post<Message>(`${this.apiUrl}/${ticketId}/messages`, {
      content
    });
  }

  /**
   * Get AI response for message
   */
  getAIResponse(ticketId: string, message: string): Observable<AIResponse> {
    return this.http.post<AIResponse>(`${this.apiUrl}/${ticketId}/ai-response`, {
      message
    });
  }

  /**
   * Escalate ticket to human agent
   */
  escalateTicket(ticketId: string): Observable<Ticket> {
    return this.http.post<Ticket>(`${this.apiUrl}/${ticketId}/escalate`, {});
  }

  /**
   * Delete ticket
   */
  deleteTicket(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /**
   * Get ticket statistics
   */
  getStatistics(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/statistics`);
  }
}

