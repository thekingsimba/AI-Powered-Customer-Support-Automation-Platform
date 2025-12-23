/**
 * RAG (Retrieval-Augmented Generation) Service
 * Combines vector search with LLM for intelligent responses
 */

import { ChatOpenAI } from '@langchain/openai';
import { PromptTemplate } from '@langchain/core/prompts';
import vectorStoreService from './vector-store.service';
import config from '../../config';
import logger from '../../utils/logger';
import { IAIResponse, ISourceDocument } from '../../types';
import { AIServiceError } from '../../utils/errors';
import { retryWithBackoff } from '../../utils/helpers';

export class RAGService {
  private llm: ChatOpenAI;

  constructor() {
    if (!config.openai.apiKey) {
      throw new AIServiceError('OpenAI API key is required for RAG service');
    }

    this.llm = new ChatOpenAI({
      openAIApiKey: config.openai.apiKey,
      modelName: config.openai.model,
      temperature: config.openai.temperature,
      maxTokens: config.openai.maxTokens,
      timeout: config.ai.timeoutMs,
    });
  }

  /**
   * Answer a question using RAG
   */
  async answerQuery(
    query: string,
    context?: {
      ticketId?: string;
      userId?: string;
      conversationHistory?: Array<{ role: string; content: string }>;
    }
  ): Promise<IAIResponse> {
    try {
      logger.info('Processing RAG query', { query: query.substring(0, 100) });

      // Retrieve relevant documents
      const relevantDocs = await vectorStoreService.search(query, config.rag.topK);

      if (relevantDocs.length === 0) {
        logger.warn('No relevant documents found for query');
        return {
          answer: "I apologize, but I couldn't find relevant information to answer your question. Would you like me to escalate this to a human agent?",
          confidence: 0.3,
          sources: [],
          shouldEscalate: true,
          escalationReason: 'No relevant knowledge base articles found',
          metadata: { query },
        };
      }

      // Build context from retrieved documents
      const contextText = this.buildContext(relevantDocs);

      // Generate answer using LLM
      const answer = await retryWithBackoff(
        () => this.generateAnswer(query, contextText, context),
        config.ai.maxRetries
      );

      // Calculate confidence based on source relevance
      const confidence = this.calculateConfidence(relevantDocs);

      // Determine if escalation is needed
      const shouldEscalate = this.shouldEscalate(confidence, answer, context);
      const escalationReason = shouldEscalate
        ? this.getEscalationReason(confidence, relevantDocs)
        : undefined;

      logger.info('RAG query processed successfully', {
        confidence,
        shouldEscalate,
        sourceCount: relevantDocs.length,
      });

      return {
        answer,
        confidence,
        sources: relevantDocs,
        shouldEscalate,
        escalationReason,
        metadata: {
          query,
          sourceCount: relevantDocs.length,
          model: config.openai.model,
          ...context,
        },
      };
    } catch (error) {
      logger.error('RAG query failed:', error);
      throw new AIServiceError('Failed to process query');
    }
  }

  /**
   * Generate answer using LLM with context
   */
  private async generateAnswer(
    query: string,
    context: string,
    additionalContext?: {
      conversationHistory?: Array<{ role: string; content: string }>;
    }
  ): Promise<string> {
    const conversationHistory = additionalContext?.conversationHistory || [];
    const historyText =
      conversationHistory.length > 0
        ? conversationHistory
            .slice(-5) // Last 5 messages
            .map((msg) => `${msg.role}: ${msg.content}`)
            .join('\n')
        : '';

    const promptTemplate = PromptTemplate.fromTemplate(`
You are an expert customer support AI assistant. Your goal is to provide helpful, accurate, and professional responses to customer inquiries.

Context from knowledge base:
{context}

${historyText ? `Previous conversation:\n${historyText}\n` : ''}

Customer question: {query}

Instructions:
1. Answer the question based ONLY on the provided context
2. Be concise but thorough
3. Use a friendly and professional tone
4. If the context doesn't contain enough information, acknowledge this and suggest escalating to a human agent
5. Include relevant details from the context
6. Format your response clearly with bullet points or numbered lists when appropriate

Answer:
    `);

    const formattedPrompt = await promptTemplate.format({
      context,
      query,
    });

    const response = await this.llm.invoke(formattedPrompt);

    return response.content as string;
  }

  /**
   * Build context string from source documents
   */
  private buildContext(sources: ISourceDocument[]): string {
    return sources
      .map((source, idx) => {
        return `
[Source ${idx + 1}: ${source.title} (Relevance: ${(source.score * 100).toFixed(1)}%)]
${source.content}
        `.trim();
      })
      .join('\n\n---\n\n');
  }

  /**
   * Calculate confidence score based on source relevance
   */
  private calculateConfidence(sources: ISourceDocument[]): number {
    if (sources.length === 0) return 0;

    // Average of top 3 sources' scores
    const topSources = sources.slice(0, 3);
    const avgScore = topSources.reduce((sum, s) => sum + s.score, 0) / topSources.length;

    // Normalize to 0-1 range
    return Math.min(avgScore, 1);
  }

  /**
   * Determine if query should be escalated to human agent
   */
  private shouldEscalate(
    confidence: number,
    answer: string,
    context?: {
      conversationHistory?: Array<{ role: string; content: string }>;
    }
  ): boolean {
    // Low confidence
    if (confidence < config.ai.confidenceThreshold) {
      return true;
    }

    // Answer suggests escalation
    const escalationKeywords = [
      'escalate',
      'human agent',
      'speak to someone',
      'talk to a person',
      "can't help",
      "don't have enough information",
    ];

    const answerLower = answer.toLowerCase();
    if (escalationKeywords.some((keyword) => answerLower.includes(keyword))) {
      return true;
    }

    // Too many back-and-forth messages
    if (context?.conversationHistory && context.conversationHistory.length > 10) {
      return true;
    }

    return false;
  }

  /**
   * Get escalation reason
   */
  private getEscalationReason(
    confidence: number,
    sources: ISourceDocument[]
  ): string {
    if (confidence < config.ai.confidenceThreshold) {
      return `Low confidence (${(confidence * 100).toFixed(1)}%)`;
    }

    if (sources.length === 0) {
      return 'No relevant knowledge base articles found';
    }

    return 'Complex query requiring human expertise';
  }

  /**
   * Summarize conversation
   */
  async summarizeConversation(
    messages: Array<{ role: string; content: string }>
  ): Promise<string> {
    try {
      const conversationText = messages
        .map((msg) => `${msg.role}: ${msg.content}`)
        .join('\n');

      const promptTemplate = PromptTemplate.fromTemplate(`
Summarize the following customer support conversation in 2-3 sentences. Focus on:
1. The main issue or question
2. Key points discussed
3. Current status/resolution

Conversation:
{conversation}

Summary:
      `);

      const formattedPrompt = await promptTemplate.format({
        conversation: conversationText,
      });

      const response = await this.llm.invoke(formattedPrompt);

      return response.content as string;
    } catch (error) {
      logger.error('Failed to summarize conversation:', error);
      throw new AIServiceError('Failed to summarize conversation');
    }
  }
}

export default new RAGService();

