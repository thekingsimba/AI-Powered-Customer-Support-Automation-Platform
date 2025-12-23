/**
 * Ticket Classification Service
 * Automatically categorizes tickets using AI
 */

import { ChatOpenAI } from '@langchain/openai';
import { PromptTemplate } from '@langchain/core/prompts';
import config from '../../config';
import logger from '../../utils/logger';
import { TicketCategory } from '../../types';
import { AIServiceError } from '../../utils/errors';

export class ClassifierService {
  private llm: ChatOpenAI;
  private categories: TicketCategory[];

  constructor() {
    if (!config.openai.apiKey) {
      throw new AIServiceError('OpenAI API key is required for classifier service');
    }

    this.llm = new ChatOpenAI({
      openAIApiKey: config.openai.apiKey,
      modelName: config.openai.model,
      temperature: 0.2, // Low temperature for consistent classification
      maxTokens: 50,
    });

    this.categories = Object.values(TicketCategory);
  }

  /**
   * Classify ticket based on subject and description
   */
  async classifyTicket(subject: string, description: string): Promise<TicketCategory> {
    try {
      const promptTemplate = PromptTemplate.fromTemplate(`
Classify the following support ticket into ONE of these categories: ${this.categories.join(', ')}

Category definitions:
- billing: Payment issues, invoices, subscriptions, pricing
- technical: Bugs, errors, system issues, performance problems
- feature_request: New feature suggestions, enhancements
- bug_report: Software bugs, unexpected behavior
- account: Login issues, account settings, profile management
- general: General questions, how-to inquiries
- other: Anything that doesn't fit above categories

Subject: {subject}
Description: {description}

Respond with ONLY the category name (one word, lowercase).

Category:
      `);

      const formattedPrompt = await promptTemplate.format({
        subject,
        description,
      });

      const response = await this.llm.invoke(formattedPrompt);
      const category = this.parseCategory(response.content as string);

      logger.info('Ticket classified', { category, subject: subject.substring(0, 50) });

      return category;
    } catch (error) {
      logger.error('Ticket classification failed:', error);
      // Default to general on error
      return TicketCategory.GENERAL;
    }
  }

  /**
   * Extract tags from ticket content
   */
  async extractTags(subject: string, description: string): Promise<string[]> {
    try {
      const promptTemplate = PromptTemplate.fromTemplate(`
Extract 3-5 relevant tags from the following support ticket. Tags should be single words or short phrases.

Subject: {subject}
Description: {description}

Respond with tags separated by commas.

Tags:
      `);

      const formattedPrompt = await promptTemplate.format({
        subject,
        description,
      });

      const response = await this.llm.invoke(formattedPrompt);

      const tags = (response.content as string)
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter((tag) => tag.length > 0)
        .slice(0, 5); // Max 5 tags

      logger.info('Tags extracted', { tags, subject: subject.substring(0, 50) });

      return tags;
    } catch (error) {
      logger.error('Tag extraction failed:', error);
      return [];
    }
  }

  /**
   * Comprehensive ticket analysis
   */
  async analyzeTicket(
    subject: string,
    description: string
  ): Promise<{
    category: TicketCategory;
    tags: string[];
  }> {
    try {
      const [category, tags] = await Promise.all([
        this.classifyTicket(subject, description),
        this.extractTags(subject, description),
      ]);

      return { category, tags };
    } catch (error) {
      logger.error('Ticket analysis failed:', error);
      return {
        category: TicketCategory.GENERAL,
        tags: [],
      };
    }
  }

  /**
   * Parse category from LLM response
   */
  private parseCategory(response: string): TicketCategory {
    const normalized = response.toLowerCase().trim();

    // Try to find exact match
    for (const category of this.categories) {
      if (normalized.includes(category)) {
        return category;
      }
    }

    // Default to general
    return TicketCategory.GENERAL;
  }
}

export default new ClassifierService();

