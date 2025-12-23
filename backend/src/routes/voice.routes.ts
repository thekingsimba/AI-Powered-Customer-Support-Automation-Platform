import { Router } from 'express';
import voiceController from '../controllers/voice.controller';
import { authenticate } from '../middleware/auth';
import multer from 'multer';

const router = Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB max file size
  },
  fileFilter: (req, file, cb) => {
    // Accept audio files only
    if (file.mimetype.startsWith('audio/') || file.mimetype === 'video/webm') {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'));
    }
  },
});

/**
 * Voice Routes
 * All routes require authentication
 */

// Transcribe voice message
router.post(
  '/transcribe',
  authenticate,
  upload.single('audio'),
  voiceController.transcribeVoice
);

// Text to speech
router.post('/synthesize', authenticate, voiceController.synthesizeVoice);

// Get AI voice response
router.post('/ai-response', authenticate, voiceController.getAIVoiceResponse);

// Get voice file
router.get('/:filename', authenticate, voiceController.getVoiceFile);

// Get supported languages
router.get('/languages', authenticate, voiceController.getSupportedLanguages);

// Get available voices
router.get('/voices', authenticate, voiceController.getAvailableVoices);

// Record voice call metadata
router.post('/call', authenticate, voiceController.recordVoiceCall);

export default router;

