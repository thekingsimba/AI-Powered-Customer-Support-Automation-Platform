import { Injectable, inject } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '@environments/environment';
import { AuthService } from './auth.service';
import { Message } from '../models/interfaces';

@Injectable({
  providedIn: 'root'
})
export class WebSocketService {
  private authService = inject(AuthService);
  private socket: Socket | null = null;
  private connected$ = new BehaviorSubject<boolean>(false);
  private newMessage$ = new BehaviorSubject<Message | null>(null);
  private aiResponse$ = new BehaviorSubject<any>(null);
  private typingStatus$ = new BehaviorSubject<any>(null);

  /**
   * Connect to WebSocket server
   */
  connect(): void {
    const token = this.authService.getToken();
    if (!token) {
      console.error('No auth token available');
      return;
    }

    this.socket = io(environment.wsUrl, {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    this.setupEventListeners();
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected$.next(false);
    }
  }

  /**
   * Check if connected
   */
  isConnected(): Observable<boolean> {
    return this.connected$.asObservable();
  }

  /**
   * Join a ticket room
   */
  joinTicket(ticketId: string): void {
    this.socket?.emit('join-ticket', { ticketId });
  }

  /**
   * Leave a ticket room
   */
  leaveTicket(ticketId: string): void {
    this.socket?.emit('leave-ticket', { ticketId });
  }

  /**
   * Send message to ticket
   */
  sendMessage(ticketId: string, content: string): void {
    this.socket?.emit('send-message', {
      ticketId,
      content
    });
  }

  /**
   * Request AI response
   */
  requestAIResponse(ticketId: string, message: string): void {
    this.socket?.emit('ai-request', {
      ticketId,
      message
    });
  }

  /**
   * Send typing indicator
   */
  sendTyping(ticketId: string, isTyping: boolean): void {
    this.socket?.emit('typing', {
      ticketId,
      isTyping
    });
  }

  /**
   * Listen for new messages
   */
  onNewMessage(): Observable<Message | null> {
    return this.newMessage$.asObservable();
  }

  /**
   * Listen for AI responses
   */
  onAIResponse(): Observable<any> {
    return this.aiResponse$.asObservable();
  }

  /**
   * Listen for typing status
   */
  onTypingStatus(): Observable<any> {
    return this.typingStatus$.asObservable();
  }

  /**
   * Setup event listeners
   */
  private setupEventListeners(): void {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('WebSocket connected');
      this.connected$.next(true);
    });

    this.socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
      this.connected$.next(false);
    });

    this.socket.on('connected', (data) => {
      console.log('WebSocket authenticated:', data);
    });

    // Message events
    this.socket.on('new-message', (message: Message) => {
      console.log('New message received:', message);
      this.newMessage$.next(message);
    });

    this.socket.on('ai-response', (data) => {
      console.log('AI response received:', data);
      this.aiResponse$.next(data);
    });

    this.socket.on('typing', (data) => {
      this.typingStatus$.next(data);
    });

    // Error events
    this.socket.on('error', (error) => {
      console.error('WebSocket error:', error);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
    });
  }
}

