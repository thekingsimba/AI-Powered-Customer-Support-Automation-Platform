import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject, BehaviorSubject } from 'rxjs';
import { environment } from '@environments/environment';

export interface VoiceRecording {
  blob: Blob;
  duration: number;
  url: string;
}

export interface TranscriptionResult {
  text: string;
  language: string;
  duration: number;
  confidence: number;
}

export interface Voice {
  id: string;
  name: string;
  description: string;
}

@Injectable({
  providedIn: 'root'
})
export class VoiceService {
  private http = inject(HttpClient);
  
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private recordingSubject = new BehaviorSubject<boolean>(false);
  private audioContextSubject = new Subject<AudioContext>();
  
  public recording$ = this.recordingSubject.asObservable();

  /**
   * Check if browser supports voice recording
   */
  isSupported(): boolean {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }

  /**
   * Start recording audio
   */
  async startRecording(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Create media recorder
      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm'
      });
      
      this.audioChunks = [];
      
      // Handle data available
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };
      
      // Start recording
      this.mediaRecorder.start();
      this.recordingSubject.next(true);
      
      console.log('Recording started');
    } catch (error) {
      console.error('Error starting recording:', error);
      throw new Error('Failed to start recording. Please check microphone permissions.');
    }
  }

  /**
   * Stop recording and return the audio blob
   */
  async stopRecording(): Promise<VoiceRecording> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('No active recording'));
        return;
      }

      const startTime = Date.now();

      this.mediaRecorder.onstop = () => {
        const duration = (Date.now() - startTime) / 1000;
        const blob = new Blob(this.audioChunks, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        
        // Stop all tracks
        this.mediaRecorder?.stream.getTracks().forEach(track => track.stop());
        
        this.recordingSubject.next(false);
        
        resolve({
          blob,
          duration,
          url
        });
      };

      this.mediaRecorder.stop();
    });
  }

  /**
   * Cancel recording
   */
  cancelRecording(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.stop();
      this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
      this.audioChunks = [];
      this.recordingSubject.next(false);
    }
  }

  /**
   * Upload and transcribe voice message
   */
  transcribeVoice(audioBlob: Blob, ticketId: string): Observable<any> {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');
    formData.append('ticketId', ticketId);

    return this.http.post(`${environment.apiUrl}/voice/transcribe`, formData);
  }

  /**
   * Convert text to speech
   */
  synthesizeVoice(text: string, voice: string = 'nova'): Observable<Blob> {
    return this.http.post(
      `${environment.apiUrl}/voice/synthesize`,
      { text, voice },
      { responseType: 'blob' }
    );
  }

  /**
   * Get AI voice response
   */
  getAIVoiceResponse(ticketId: string, message: string, voice: string = 'nova'): Observable<Blob> {
    return this.http.post(
      `${environment.apiUrl}/voice/ai-response`,
      { ticketId, message, voice },
      { responseType: 'blob' }
    );
  }

  /**
   * Get supported languages
   */
  getSupportedLanguages(): Observable<{ languages: string[] }> {
    return this.http.get<{ languages: string[] }>(`${environment.apiUrl}/voice/languages`);
  }

  /**
   * Get available voices
   */
  getAvailableVoices(): Observable<{ voices: Voice[] }> {
    return this.http.get<{ voices: Voice[] }>(`${environment.apiUrl}/voice/voices`);
  }

  /**
   * Play audio from blob
   */
  playAudio(blob: Blob): HTMLAudioElement {
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.play();
    
    // Clean up URL after playing
    audio.onended = () => {
      URL.revokeObjectURL(url);
    };
    
    return audio;
  }

  /**
   * Play audio from URL
   */
  playAudioFromUrl(url: string): HTMLAudioElement {
    const audio = new Audio(url);
    audio.play();
    return audio;
  }

  /**
   * Record voice call metadata
   */
  recordVoiceCall(ticketId: string, duration: number, recordingUrl?: string): Observable<any> {
    return this.http.post(`${environment.apiUrl}/voice/call`, {
      ticketId,
      duration,
      recordingUrl
    });
  }

  /**
   * Get audio visualizer context
   */
  createAudioVisualizer(stream: MediaStream): AudioContext {
    const audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    
    analyser.fftSize = 256;
    source.connect(analyser);
    
    this.audioContextSubject.next(audioContext);
    return audioContext;
  }

  /**
   * Format duration to mm:ss
   */
  formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
}

