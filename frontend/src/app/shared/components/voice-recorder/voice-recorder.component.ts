import { Component, Output, EventEmitter, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { VoiceService, VoiceRecording } from '../../../core/services/voice.service';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-voice-recorder',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  template: `
    <div class="voice-recorder">
      <!-- Not Recording State -->
      <button 
        *ngIf="!isRecording && !recordedAudio"
        mat-fab 
        color="primary"
        (click)="startRecording()"
        [disabled]="!isSupported"
        matTooltip="Hold to record voice message">
        <mat-icon>mic</mat-icon>
      </button>

      <!-- Recording State -->
      <div *ngIf="isRecording" class="recording-container">
        <button 
          mat-fab 
          color="warn"
          (click)="stopRecording()"
          class="recording-button">
          <mat-icon>stop</mat-icon>
        </button>
        <div class="recording-info">
          <span class="recording-indicator">●</span>
          <span class="recording-time">{{ formattedDuration }}</span>
        </div>
        <button 
          mat-icon-button
          (click)="cancelRecording()"
          matTooltip="Cancel">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <!-- Recorded Audio State -->
      <div *ngIf="recordedAudio && !isRecording" class="recorded-container">
        <button 
          mat-icon-button
          color="primary"
          (click)="playRecording()"
          matTooltip="Play recording">
          <mat-icon>{{ isPlaying ? 'pause' : 'play_arrow' }}</mat-icon>
        </button>
        <div class="recorded-info">
          <span class="recorded-duration">{{ formatDuration(recordedAudio.duration) }}</span>
        </div>
        <button 
          mat-raised-button
          color="primary"
          (click)="sendRecording()"
          [disabled]="isSending"
          class="send-button">
          <mat-spinner *ngIf="isSending" diameter="20"></mat-spinner>
          <mat-icon *ngIf="!isSending">send</mat-icon>
          <span *ngIf="!isSending">Send</span>
        </button>
        <button 
          mat-icon-button
          (click)="deleteRecording()"
          matTooltip="Delete">
          <mat-icon>delete</mat-icon>
        </button>
      </div>

      <!-- Not Supported Message -->
      <div *ngIf="!isSupported" class="not-supported">
        <mat-icon>mic_off</mat-icon>
        <span>Voice recording not supported in this browser</span>
      </div>
    </div>
  `,
  styles: [`
    .voice-recorder {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .recording-container,
    .recorded-container {
      display: flex;
      align-items: center;
      gap: 12px;
      animation: fadeIn 0.3s;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.9); }
      to { opacity: 1; transform: scale(1); }
    }

    .recording-button {
      animation: pulse 1.5s infinite;
    }

    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.1); }
    }

    .recording-info {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background-color: #f5f5f5;
      border-radius: 20px;
    }

    .recording-indicator {
      color: #f44336;
      font-size: 24px;
      animation: blink 1s infinite;
    }

    @keyframes blink {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.3; }
    }

    .recording-time {
      font-family: 'Courier New', monospace;
      font-size: 18px;
      font-weight: 600;
      min-width: 50px;
    }

    .recorded-info {
      padding: 8px 16px;
      background-color: #e3f2fd;
      border-radius: 20px;
    }

    .recorded-duration {
      font-family: 'Courier New', monospace;
      font-size: 16px;
      font-weight: 600;
      color: #1976d2;
    }

    .send-button {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .not-supported {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px;
      background-color: #ffebee;
      border-radius: 8px;
      color: #c62828;
    }

    mat-spinner {
      display: inline-block;
      margin: 0;
    }
  `]
})
export class VoiceRecorderComponent implements OnDestroy {
  @Output() recordingComplete = new EventEmitter<VoiceRecording>();
  
  private voiceService = inject(VoiceService);
  
  isRecording = false;
  isPlaying = false;
  isSending = false;
  isSupported = false;
  recordedAudio: VoiceRecording | null = null;
  recordingDuration = 0;
  formattedDuration = '00:00';
  
  private timerSubscription?: Subscription;
  private currentAudio?: HTMLAudioElement;

  ngOnInit(): void {
    this.isSupported = this.voiceService.isSupported();
  }

  ngOnDestroy(): void {
    this.timerSubscription?.unsubscribe();
    this.currentAudio?.pause();
  }

  async startRecording(): Promise<void> {
    try {
      await this.voiceService.startRecording();
      this.isRecording = true;
      this.recordingDuration = 0;
      
      // Start timer
      this.timerSubscription = interval(1000).subscribe(() => {
        this.recordingDuration++;
        this.formattedDuration = this.formatDuration(this.recordingDuration);
      });
    } catch (error) {
      console.error('Failed to start recording:', error);
      alert('Failed to start recording. Please check microphone permissions.');
    }
  }

  async stopRecording(): Promise<void> {
    try {
      const recording = await this.voiceService.stopRecording();
      this.recordedAudio = recording;
      this.isRecording = false;
      this.timerSubscription?.unsubscribe();
    } catch (error) {
      console.error('Failed to stop recording:', error);
    }
  }

  cancelRecording(): void {
    this.voiceService.cancelRecording();
    this.isRecording = false;
    this.recordedAudio = null;
    this.timerSubscription?.unsubscribe();
  }

  playRecording(): void {
    if (!this.recordedAudio) return;

    if (this.isPlaying) {
      this.currentAudio?.pause();
      this.isPlaying = false;
    } else {
      this.currentAudio = this.voiceService.playAudio(this.recordedAudio.blob);
      this.isPlaying = true;
      
      this.currentAudio.onended = () => {
        this.isPlaying = false;
      };
    }
  }

  sendRecording(): void {
    if (!this.recordedAudio) return;
    
    this.isSending = true;
    this.recordingComplete.emit(this.recordedAudio);
    
    // Reset after sending
    setTimeout(() => {
      this.isSending = false;
      this.recordedAudio = null;
    }, 1000);
  }

  deleteRecording(): void {
    if (this.recordedAudio?.url) {
      URL.revokeObjectURL(this.recordedAudio.url);
    }
    this.recordedAudio = null;
    this.isPlaying = false;
    this.currentAudio?.pause();
  }

  formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
}

