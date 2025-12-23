import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatBadgeModule } from '@angular/material/badge';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { WebSocketService } from '../../core/services/websocket.service';
import { AuthService } from '../../core/services/auth.service';
import { VoiceService, VoiceRecording } from '../../core/services/voice.service';
import { Message } from '../../core/models/interfaces';
import { VoiceRecorderComponent } from '../../shared/components/voice-recorder/voice-recorder.component';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
    MatFormFieldModule,
    MatInputModule,
    MatListModule,
    MatBadgeModule,
    MatSlideToggleModule,
    VoiceRecorderComponent
  ],
  template: `
    <div class="chat-container">
      <mat-toolbar color="primary">
        <button mat-icon-button routerLink="/dashboard">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <span>Live Chat</span>
        <span class="spacer"></span>
        <mat-slide-toggle [(ngModel)]="aiEnabled" color="accent">
          AI Assistant
        </mat-slide-toggle>
        <mat-icon [class.connected]="isConnected" class="status-indicator">
          {{ isConnected ? 'wifi' : 'wifi_off' }}
        </mat-icon>
      </mat-toolbar>

      <div class="chat-content">
        <mat-card class="messages-card">
          <div class="messages-container" #messagesContainer>
            <div *ngFor="let message of messages" 
                 [class]="'message message-' + message.senderType">
              <div class="message-header">
                <mat-icon *ngIf="message.senderType === 'ai'">smart_toy</mat-icon>
                <mat-icon *ngIf="message.senderType === 'agent'">support_agent</mat-icon>
                <mat-icon *ngIf="message.senderType === 'customer'">person</mat-icon>
                <span class="sender-name">{{ getSenderName(message) }}</span>
                <span class="message-time">{{ message.createdAt | date: 'short' }}</span>
              </div>
              <div class="message-content">
                {{ message.content }}
              </div>
              <div *ngIf="message.sentiment" class="message-meta">
                <mat-icon class="meta-icon">mood</mat-icon>
                <span>{{ message.sentiment }}</span>
              </div>
            </div>

            <div *ngIf="isTyping" class="typing-indicator">
              <span class="typing-dot"></span>
              <span class="typing-dot"></span>
              <span class="typing-dot"></span>
              <span class="typing-text">Someone is typing...</span>
            </div>
          </div>

          <div class="message-input-container">
            <div class="input-actions">
              <!-- Voice Recorder -->
              <app-voice-recorder 
                (recordingComplete)="onVoiceRecording($event)">
              </app-voice-recorder>
              
              <!-- Text Input -->
              <mat-form-field appearance="outline" class="message-input">
                <mat-label>Type your message...</mat-label>
                <input matInput 
                       [(ngModel)]="messageText" 
                       (keyup.enter)="sendMessage()"
                       (input)="onTyping()"
                       placeholder="Ask a question or report an issue">
                <button mat-icon-button matSuffix 
                        (click)="sendMessage()" 
                        [disabled]="!messageText.trim()">
                  <mat-icon>send</mat-icon>
                </button>
              </mat-form-field>
            </div>
          </div>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .chat-container {
      height: 100vh;
      display: flex;
      flex-direction: column;
    }

    .spacer {
      flex: 1 1 auto;
    }

    .status-indicator {
      margin-left: 16px;
      color: #ff5722;
    }

    .status-indicator.connected {
      color: #4caf50;
    }

    .chat-content {
      padding: 24px;
      flex: 1;
      overflow: hidden;
      display: flex;
    }

    .messages-card {
      flex: 1;
      display: flex;
      flex-direction: column;
      padding: 0;
    }

    .messages-container {
      flex: 1;
      overflow-y: auto;
      padding: 24px;
      background-color: #f5f5f5;
    }

    .message {
      margin-bottom: 16px;
      padding: 12px;
      border-radius: 8px;
      max-width: 70%;
      animation: fadeIn 0.3s;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .message-customer {
      background-color: #e3f2fd;
      margin-left: auto;
      border-top-right-radius: 0;
    }

    .message-agent {
      background-color: #fff3e0;
      margin-right: auto;
      border-top-left-radius: 0;
    }

    .message-ai {
      background-color: #f3e5f5;
      margin-right: auto;
      border-top-left-radius: 0;
      border-left: 3px solid #9c27b0;
    }

    .message-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
      font-size: 12px;
      color: #666;
    }

    .message-header mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    .sender-name {
      font-weight: 600;
    }

    .message-time {
      margin-left: auto;
      font-size: 11px;
    }

    .message-content {
      color: #333;
      line-height: 1.5;
    }

    .message-meta {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-top: 8px;
      font-size: 11px;
      color: #999;
    }

    .meta-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
    }

    .typing-indicator {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 12px;
      background-color: white;
      border-radius: 8px;
      max-width: fit-content;
    }

    .typing-dot {
      width: 8px;
      height: 8px;
      background-color: #999;
      border-radius: 50%;
      animation: typing 1.4s infinite;
    }

    .typing-dot:nth-child(2) {
      animation-delay: 0.2s;
    }

    .typing-dot:nth-child(3) {
      animation-delay: 0.4s;
    }

    @keyframes typing {
      0%, 60%, 100% { transform: translateY(0); }
      30% { transform: translateY(-10px); }
    }

    .typing-text {
      margin-left: 8px;
      font-size: 12px;
      color: #999;
    }

    .message-input-container {
      padding: 16px;
      background-color: white;
      border-top: 1px solid #e0e0e0;
    }

    .input-actions {
      display: flex;
      gap: 12px;
      align-items: flex-end;
    }

    .message-input {
      flex: 1;
    }

    @media (max-width: 768px) {
      .message {
        max-width: 85%;
      }
    }
  `]
})
export class ChatComponent implements OnInit, OnDestroy {
  private wsService = inject(WebSocketService);
  private authService = inject(AuthService);
  private voiceService = inject(VoiceService);

  messages: Message[] = [];
  messageText = '';
  isConnected = false;
  isTyping = false;
  aiEnabled = true;
  currentTicketId = 'demo-ticket-123'; // In real app, this would come from route params
  isProcessingVoice = false;

  ngOnInit(): void {
    this.connectWebSocket();
    this.loadMessages();
  }

  ngOnDestroy(): void {
    this.wsService.disconnect();
  }

  connectWebSocket(): void {
    this.wsService.connect();

    this.wsService.isConnected().subscribe(connected => {
      this.isConnected = connected;
      if (connected) {
        this.wsService.joinTicket(this.currentTicketId);
      }
    });

    this.wsService.onNewMessage().subscribe(message => {
      if (message) {
        this.messages.push(message);
        this.scrollToBottom();
      }
    });

    this.wsService.onAIResponse().subscribe(response => {
      if (response) {
        const aiMessage: Message = {
          id: Date.now().toString(),
          ticketId: this.currentTicketId,
          content: response.response,
          senderId: 'ai',
          senderType: 'ai',
          createdAt: new Date()
        };
        this.messages.push(aiMessage);
        this.scrollToBottom();
      }
    });

    this.wsService.onTypingStatus().subscribe(status => {
      this.isTyping = status?.isTyping || false;
    });
  }

  loadMessages(): void {
    // Demo messages
    this.messages = [
      {
        id: '1',
        ticketId: this.currentTicketId,
        content: 'Hello! How can I help you today?',
        senderId: 'ai',
        senderType: 'ai',
        createdAt: new Date(Date.now() - 300000)
      },
      {
        id: '2',
        ticketId: this.currentTicketId,
        content: 'I need help with my account settings',
        senderId: this.authService.getCurrentUser()?.id || 'user',
        senderType: 'customer',
        createdAt: new Date(Date.now() - 200000)
      }
    ];
  }

  sendMessage(): void {
    if (!this.messageText.trim()) return;

    const message: Message = {
      id: Date.now().toString(),
      ticketId: this.currentTicketId,
      content: this.messageText,
      senderId: this.authService.getCurrentUser()?.id || 'user',
      senderType: 'customer',
      createdAt: new Date()
    };

    this.messages.push(message);
    this.wsService.sendMessage(this.currentTicketId, this.messageText);

    if (this.aiEnabled) {
      this.wsService.requestAIResponse(this.currentTicketId, this.messageText);
    }

    this.messageText = '';
    this.scrollToBottom();
  }

  onTyping(): void {
    this.wsService.sendTyping(this.currentTicketId, !!this.messageText);
  }

  getSenderName(message: Message): string {
    switch (message.senderType) {
      case 'ai': return 'AI Assistant';
      case 'agent': return 'Support Agent';
      case 'customer': return 'You';
      default: return 'Unknown';
    }
  }

  scrollToBottom(): void {
    setTimeout(() => {
      const container = document.querySelector('.messages-container');
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }, 100);
  }

  /**
   * Handle voice recording completion
   */
  onVoiceRecording(recording: VoiceRecording): void {
    this.isProcessingVoice = true;

    // Upload and transcribe
    this.voiceService.transcribeVoice(recording.blob, this.currentTicketId).subscribe({
      next: (response) => {
        // Add the transcribed message to chat
        const message: Message = {
          id: response.message.id,
          ticketId: this.currentTicketId,
          content: response.transcription.text,
          senderId: this.authService.getCurrentUser()?.id || 'user',
          senderType: 'customer',
          createdAt: new Date()
        };
        
        this.messages.push(message);
        this.scrollToBottom();

        // Request AI response if enabled
        if (this.aiEnabled) {
          this.getAIVoiceResponse(response.transcription.text);
        }

        this.isProcessingVoice = false;
      },
      error: (error) => {
        console.error('Voice transcription error:', error);
        alert('Failed to process voice message. Please try again.');
        this.isProcessingVoice = false;
      }
    });
  }

  /**
   * Get AI voice response
   */
  getAIVoiceResponse(text: string): void {
    this.voiceService.getAIVoiceResponse(this.currentTicketId, text).subscribe({
      next: (audioBlob) => {
        // Play the AI voice response
        this.voiceService.playAudio(audioBlob);
        
        console.log('AI voice response received and playing');
      },
      error: (error) => {
        console.error('AI voice response error:', error);
      }
    });
  }
}

