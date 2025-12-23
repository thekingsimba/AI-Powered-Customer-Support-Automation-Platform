/**
 * Sentiment Analysis Service
 * Analyzes sentiment and urgency of customer messages
 */

import { ChatOpenAI } from '@langchain/openai';
import { PromptTemplate } from '@langchain/core/prompts';
import config from '../../config';
import logger from '../../utils/logger';
import { Sentiment, TicketPriority } from '../../types';
import { AIServiceError } from '../../utils/errors';

export class SentimentService {
  private llm: ChatOpenAI;

  constructor() {
    if (!config.openai.apiKey) {
      throw new AIServiceError('OpenAI API key is required for sentiment service');
    }

    this.llm = new ChatOpenAI({
      openAIApiKey: config.openai.apiKey,
      modelName: config.openai.model,
      temperature: 0.3, // Lower temperature for more consistent results
      maxTokens: 100,
    });
  }

  /**
   * Analyze sentiment of text
   */
  async analyzeSentiment(text: string): Promise<Sentiment> {
    try {
      const promptTemplate = PromptTemplate.fromTemplate(`
Analyze the sentiment of the following customer message. Respond with ONLY ONE WORD: positive, neutral, or negative.

Message: {text}

Sentiment:
      `);

      const formattedPrompt = await promptTemplate.format({ text });
      const response = await this.llm.invoke(formattedPrompt);

      const sentiment = this.parseSentiment(response.content as string);

      logger.info('Sentiment analyzed', { sentiment, textLength: text.length });

      return sentiment;
    } catch (error) {
      logger.error('Sentiment analysis failed:', error);
      // Default to neutral on error
      return Sentiment.NEUTRAL;
    }
  }

  /**
   * Analyze urgency and determine priority
   */
  async analyzeUrgency(text: string): Promise<TicketPriority> {
    try {
      const promptTemplate = PromptTemplate.fromTemplate(`
Analyze the urgency of the following customer message. Respond with ONLY ONE WORD: low, medium, high, or urgent.

Consider these factors:
- Urgent: System down, critical bug, security issue, immediate business impact
- High: Important feature not working, significant inconvenience
- Medium: General questions, minor issues
- Low: Feature requests, general inquiries

Message: {text}

Priority:
      `);

      const formattedPrompt = await promptTemplate.format({ text });
      const response = await this.llm.invoke(formattedPrompt);

      const priority = this.parsePriority(response.content as string);

      logger.info('Urgency analyzed', { priority, textLength: text.length });

      return priority;
    } catch (error) {
      logger.error('Urgency analysis failed:', error);
      // Default to medium on error
      return TicketPriority.MEDIUM;
    }
  }

  /**
   * Comprehensive analysis: sentiment + urgency
   */
  async analyzeMessage(
    text: string
  ): Promise<{ sentiment: Sentiment; priority: TicketPriority }> {
    try {
      const [sentiment, priority] = await Promise.all([
        this.analyzeSentiment(text),
        this.analyzeUrgency(text),
      ]);

      return { sentiment, priority };
    } catch (error) {
      logger.error('Message analysis failed:', error);
      return {
        sentiment: Sentiment.NEUTRAL,
        priority: TicketPriority.MEDIUM,
      };
    }
  }

  /**
   * Detect if message contains frustration or anger
   */
  async detectFrustration(text: string): Promise<boolean> {
    const frustrationKeywords = [
      'frustrated',
      'angry',
      'unacceptable',
      'terrible',
      'awful',
      'horrible',
      'worst',
      'disappointed',
      'ridiculous',
      'pathetic',
    ];

    const textLower = text.toLowerCase();
    const hasKeywords = frustrationKeywords.some((keyword) =>
      textLower.includes(keyword)
    );

    // If keywords found, confirm with sentiment analysis
    if (hasKeywords) {
      const sentiment = await this.analyzeSentiment(text);
      return sentiment === Sentiment.NEGATIVE;
    }

    return false;
  }

  /**
   * Parse sentiment from LLM response
   */
  private parseSentiment(response: string): Sentiment {
    const normalized = response.toLowerCase().trim();

    if (normalized.includes('positive')) return Sentiment.POSITIVE;
    if (normalized.includes('negative')) return Sentiment.NEGATIVE;
    return Sentiment.NEUTRAL;
  }

  /**
   * Parse priority from LLM response
   */
  private parsePriority(response: string): TicketPriority {
    const normalized = response.toLowerCase().trim();

    if (normalized.includes('urgent')) return TicketPriority.URGENT;
    if (normalized.includes('high')) return TicketPriority.HIGH;
    if (normalized.includes('low')) return TicketPriority.LOW;
    return TicketPriority.MEDIUM;
  }
}

export default new SentimentService();

