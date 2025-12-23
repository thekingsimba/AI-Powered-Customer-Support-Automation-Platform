import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import config from '../../config';
import logger from '../../utils/logger';

/**
 * Voice Service
 * Handles speech-to-text, text-to-speech, and voice message processing
 */
class VoiceService {
  private openai: OpenAI;
  private uploadsDir: string;

  constructor() {
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey,
    });
    
    // Create uploads directory for voice files
    this.uploadsDir = path.join(__dirname, '../../../uploads/voice');
    if (!fs.existsSync(this.uploadsDir)) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  /**
   * Convert speech to text using OpenAI Whisper
   * @param audioBuffer - Audio file buffer
   * @param filename - Original filename
   * @returns Transcribed text
   */
  async speechToText(audioBuffer: Buffer, filename: string): Promise<{
    text: string;
    language: string;
    duration: number;
  }> {
    try {
      logger.info('Starting speech-to-text transcription', { filename });

      // Save buffer temporarily
      const tempPath = path.join(this.uploadsDir, `temp-${Date.now()}-${filename}`);
      fs.writeFileSync(tempPath, audioBuffer);

      // Create file stream for OpenAI
      const audioStream = fs.createReadStream(tempPath);

      // Use Whisper API for transcription
      const response = await this.openai.audio.transcriptions.create({
        file: audioStream,
        model: 'whisper-1',
        language: 'en', // Can be made dynamic
        response_format: 'verbose_json',
      });

      // Clean up temp file
      fs.unlinkSync(tempPath);

      logger.info('Speech-to-text completed', {
        text: response.text,
        language: response.language,
        duration: response.duration,
      });

      return {
        text: response.text,
        language: response.language || 'en',
        duration: response.duration || 0,
      };
    } catch (error) {
      logger.error('Speech-to-text error', { error, filename });
      throw new Error(`Failed to transcribe audio: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Convert text to speech using OpenAI TTS
   * @param text - Text to convert
   * @param voice - Voice to use (alloy, echo, fable, onyx, nova, shimmer)
   * @returns Audio buffer
   */
  async textToSpeech(
    text: string,
    voice: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer' = 'nova'
  ): Promise<Buffer> {
    try {
      logger.info('Starting text-to-speech conversion', {
        textLength: text.length,
        voice,
      });

      // Use OpenAI TTS API
      const response = await this.openai.audio.speech.create({
        model: 'tts-1',
        voice: voice,
        input: text,
        response_format: 'mp3',
      });

      // Convert response to buffer
      const buffer = Buffer.from(await response.arrayBuffer());

      logger.info('Text-to-speech completed', {
        bufferSize: buffer.length,
      });

      return buffer;
    } catch (error) {
      logger.error('Text-to-speech error', { error, text });
      throw new Error(`Failed to generate speech: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Save voice message to storage
   * @param audioBuffer - Audio file buffer
   * @param userId - User ID
   * @param ticketId - Ticket ID
   * @returns File path and metadata
   */
  async saveVoiceMessage(
    audioBuffer: Buffer,
    userId: string,
    ticketId: string
  ): Promise<{
    filePath: string;
    fileUrl: string;
    fileSize: number;
    duration: number;
  }> {
    try {
      const filename = `voice-${ticketId}-${userId}-${Date.now()}.webm`;
      const filePath = path.join(this.uploadsDir, filename);

      // Save to disk
      fs.writeFileSync(filePath, audioBuffer);

      const fileSize = audioBuffer.length;
      const duration = await this.getAudioDuration(audioBuffer);

      logger.info('Voice message saved', {
        filename,
        fileSize,
        duration,
        userId,
        ticketId,
      });

      return {
        filePath,
        fileUrl: `/api/v1/voice/${filename}`,
        fileSize,
        duration,
      };
    } catch (error) {
      logger.error('Save voice message error', { error, userId, ticketId });
      throw new Error(`Failed to save voice message: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get audio duration (simplified - would need audio processing library for accuracy)
   * @param audioBuffer - Audio buffer
   * @returns Duration in seconds (estimated)
   */
  private async getAudioDuration(audioBuffer: Buffer): Promise<number> {
    // Simplified estimation based on file size and average bitrate
    // In production, use a library like 'fluent-ffmpeg' or 'music-metadata'
    const estimatedBitrate = 128000; // 128 kbps
    const durationSeconds = (audioBuffer.length * 8) / estimatedBitrate;
    return Math.round(durationSeconds * 10) / 10;
  }

  /**
   * Transcribe voice message and save transcription
   * @param audioBuffer - Audio buffer
   * @param filename - Filename
   * @param ticketId - Ticket ID
   * @returns Transcription result
   */
  async transcribeVoiceMessage(
    audioBuffer: Buffer,
    filename: string,
    ticketId: string
  ): Promise<{
    text: string;
    language: string;
    duration: number;
    confidence: number;
  }> {
    try {
      const result = await this.speechToText(audioBuffer, filename);

      logger.info('Voice message transcribed', {
        ticketId,
        textLength: result.text.length,
        language: result.language,
      });

      return {
        ...result,
        confidence: 0.95, // OpenAI doesn't provide confidence, using default high value
      };
    } catch (error) {
      logger.error('Transcribe voice message error', { error, ticketId });
      throw error;
    }
  }

  /**
   * Generate AI voice response
   * @param text - Response text
   * @param voice - Voice selection
   * @returns Audio buffer
   */
  async generateAIVoiceResponse(
    text: string,
    voice: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer' = 'nova'
  ): Promise<Buffer> {
    try {
      // Limit text length for TTS
      const maxLength = 4096;
      const truncatedText = text.length > maxLength ? text.substring(0, maxLength) : text;

      const audioBuffer = await this.textToSpeech(truncatedText, voice);

      logger.info('AI voice response generated', {
        textLength: truncatedText.length,
        audioSize: audioBuffer.length,
      });

      return audioBuffer;
    } catch (error) {
      logger.error('Generate AI voice response error', { error });
      throw error;
    }
  }

  /**
   * Get voice file from storage
   * @param filename - File name
   * @returns File buffer
   */
  async getVoiceFile(filename: string): Promise<Buffer> {
    try {
      const filePath = path.join(this.uploadsDir, filename);

      if (!fs.existsSync(filePath)) {
        throw new Error('Voice file not found');
      }

      return fs.readFileSync(filePath);
    } catch (error) {
      logger.error('Get voice file error', { error, filename });
      throw error;
    }
  }

  /**
   * Delete voice file from storage
   * @param filename - File name
   */
  async deleteVoiceFile(filename: string): Promise<void> {
    try {
      const filePath = path.join(this.uploadsDir, filename);

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.info('Voice file deleted', { filename });
      }
    } catch (error) {
      logger.error('Delete voice file error', { error, filename });
      throw error;
    }
  }

  /**
   * Get supported languages for speech recognition
   */
  getSupportedLanguages(): string[] {
    return [
      'en', // English
      'es', // Spanish
      'fr', // French
      'de', // German
      'it', // Italian
      'pt', // Portuguese
      'nl', // Dutch
      'pl', // Polish
      'ru', // Russian
      'ja', // Japanese
      'ko', // Korean
      'zh', // Chinese
      'ar', // Arabic
      'hi', // Hindi
    ];
  }

  /**
   * Get available TTS voices
   */
  getAvailableVoices(): Array<{ id: string; name: string; description: string }> {
    return [
      { id: 'alloy', name: 'Alloy', description: 'Neutral and balanced' },
      { id: 'echo', name: 'Echo', description: 'Warm and friendly' },
      { id: 'fable', name: 'Fable', description: 'Expressive and dynamic' },
      { id: 'onyx', name: 'Onyx', description: 'Deep and authoritative' },
      { id: 'nova', name: 'Nova', description: 'Energetic and enthusiastic' },
      { id: 'shimmer', name: 'Shimmer', description: 'Gentle and soothing' },
    ];
  }
}

export default new VoiceService();

