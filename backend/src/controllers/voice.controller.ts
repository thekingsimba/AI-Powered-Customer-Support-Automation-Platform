import { Request, Response } from 'express';
import voiceService from '../services/voice/voice.service';
import ticketService from '../services/tickets/ticket.service';
import messageService from '../services/tickets/message.service';
import { successResponse, errorResponse } from '../utils/response';
import logger from '../utils/logger';
import multer from 'multer';
import { AuthRequest } from '../types';

/**
 * Voice Controller
 * Handles voice-related API endpoints
 */
class VoiceController {
  /**
   * Upload and transcribe voice message
   * POST /api/v1/voice/transcribe
   */
  async transcribeVoice(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.file) {
        errorResponse(res, 'No audio file provided', 400);
        return;
      }

      const { ticketId } = req.body;

      if (!ticketId) {
        errorResponse(res, 'Ticket ID is required', 400);
        return;
      }

      // Transcribe audio
      const transcription = await voiceService.transcribeVoiceMessage(
        req.file.buffer,
        req.file.originalname,
        ticketId
      );

      // Save voice message
      const voiceFile = await voiceService.saveVoiceMessage(
        req.file.buffer,
        req.user!.id,
        ticketId
      );

      // Create message with transcription
      const message = await messageService.createMessage({
        ticketId,
        content: transcription.text,
        senderId: req.user!.id,
        senderType: 'customer',
        metadata: {
          isVoice: true,
          voiceUrl: voiceFile.fileUrl,
          voiceDuration: voiceFile.duration,
          transcription: transcription.text,
          language: transcription.language,
          confidence: transcription.confidence,
        },
      });

      logger.info('Voice message transcribed and saved', {
        userId: req.user!.id,
        ticketId,
        messageId: message.id,
      });

      successResponse(res, {
        message,
        transcription,
        voiceFile,
      });
    } catch (error) {
      logger.error('Transcribe voice error', { error });
      errorResponse(res, 'Failed to transcribe voice message', 500);
    }
  }

  /**
   * Convert text to speech
   * POST /api/v1/voice/synthesize
   */
  async synthesizeVoice(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { text, voice = 'nova' } = req.body;

      if (!text) {
        errorResponse(res, 'Text is required', 400);
        return;
      }

      // Generate audio
      const audioBuffer = await voiceService.textToSpeech(text, voice);

      // Set response headers
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.length,
        'Content-Disposition': 'inline; filename="speech.mp3"',
      });

      res.send(audioBuffer);

      logger.info('Text-to-speech generated', {
        userId: req.user?.id,
        textLength: text.length,
        voice,
      });
    } catch (error) {
      logger.error('Synthesize voice error', { error });
      errorResponse(res, 'Failed to synthesize speech', 500);
    }
  }

  /**
   * Get AI voice response for a message
   * POST /api/v1/voice/ai-response
   */
  async getAIVoiceResponse(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { ticketId, message, voice = 'nova' } = req.body;

      if (!ticketId || !message) {
        errorResponse(res, 'Ticket ID and message are required', 400);
        return;
      }

      // Get AI text response (reuse existing service)
      const aiResponse = await ticketService.getAIResponse(ticketId, message);

      // Convert to voice
      const audioBuffer = await voiceService.generateAIVoiceResponse(
        aiResponse.response,
        voice
      );

      // Set response headers
      res.set({
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.length,
        'Content-Disposition': 'inline; filename="ai-response.mp3"',
        'X-AI-Response': encodeURIComponent(aiResponse.response),
        'X-AI-Confidence': aiResponse.confidence.toString(),
      });

      res.send(audioBuffer);

      logger.info('AI voice response generated', {
        userId: req.user?.id,
        ticketId,
        responseLength: aiResponse.response.length,
      });
    } catch (error) {
      logger.error('AI voice response error', { error });
      errorResponse(res, 'Failed to generate AI voice response', 500);
    }
  }

  /**
   * Get voice file
   * GET /api/v1/voice/:filename
   */
  async getVoiceFile(req: Request, res: Response): Promise<void> {
    try {
      const { filename } = req.params;

      const audioBuffer = await voiceService.getVoiceFile(filename);

      // Set response headers
      res.set({
        'Content-Type': 'audio/webm',
        'Content-Length': audioBuffer.length,
        'Content-Disposition': `inline; filename="${filename}"`,
      });

      res.send(audioBuffer);
    } catch (error) {
      logger.error('Get voice file error', { error });
      errorResponse(res, 'Voice file not found', 404);
    }
  }

  /**
   * Get supported languages
   * GET /api/v1/voice/languages
   */
  async getSupportedLanguages(req: Request, res: Response): Promise<void> {
    try {
      const languages = voiceService.getSupportedLanguages();
      successResponse(res, { languages });
    } catch (error) {
      logger.error('Get supported languages error', { error });
      errorResponse(res, 'Failed to get supported languages', 500);
    }
  }

  /**
   * Get available voices
   * GET /api/v1/voice/voices
   */
  async getAvailableVoices(req: Request, res: Response): Promise<void> {
    try {
      const voices = voiceService.getAvailableVoices();
      successResponse(res, { voices });
    } catch (error) {
      logger.error('Get available voices error', { error });
      errorResponse(res, 'Failed to get available voices', 500);
    }
  }

  /**
   * Record voice call metadata
   * POST /api/v1/voice/call
   */
  async recordVoiceCall(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { ticketId, duration, recordingUrl } = req.body;

      if (!ticketId || !duration) {
        errorResponse(res, 'Ticket ID and duration are required', 400);
        return;
      }

      // Create a system message for the voice call
      const message = await messageService.createMessage({
        ticketId,
        content: `Voice call completed (Duration: ${Math.round(duration / 60)} minutes)`,
        senderId: req.user!.id,
        senderType: 'agent',
        metadata: {
          isVoiceCall: true,
          callDuration: duration,
          recordingUrl: recordingUrl || null,
        },
      });

      logger.info('Voice call recorded', {
        userId: req.user!.id,
        ticketId,
        duration,
      });

      successResponse(res, { message });
    } catch (error) {
      logger.error('Record voice call error', { error });
      errorResponse(res, 'Failed to record voice call', 500);
    }
  }
}

export default new VoiceController();

