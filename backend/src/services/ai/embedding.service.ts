/**
 * Embedding Service
 * Generates embeddings using OpenAI for vector search
 */

import { OpenAIEmbeddings } from '@langchain/openai';
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import config from '../../config';
import logger from '../../utils/logger';
import { AIServiceError } from '../../utils/errors';
import { chunkArray } from '../../utils/helpers';

export class EmbeddingService {
  private embeddings: OpenAIEmbeddings;
  private splitter: RecursiveCharacterTextSplitter;

  constructor() {
    if (!config.openai.apiKey) {
      throw new AIServiceError('OpenAI API key is required for embedding service');
    }

    this.embeddings = new OpenAIEmbeddings({
      openAIApiKey: config.openai.apiKey,
      modelName: config.openai.embeddingModel,
    });

    this.splitter = new RecursiveCharacterTextSplitter({
      chunkSize: config.rag.chunkSize,
      chunkOverlap: config.rag.chunkOverlap,
      separators: ['\n\n', '\n', '. ', ' ', ''],
    });
  }

  /**
   * Generate embedding for a single text
   */
  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const embedding = await this.embeddings.embedQuery(text);
      return embedding;
    } catch (error) {
      logger.error('Failed to generate embedding:', error);
      throw new AIServiceError('Failed to generate embedding');
    }
  }

  /**
   * Generate embeddings for multiple texts (batch)
   */
  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    try {
      // Process in batches to avoid rate limits
      const batchSize = 20;
      const batches = chunkArray(texts, batchSize);
      const allEmbeddings: number[][] = [];

      for (const batch of batches) {
        const embeddings = await this.embeddings.embedDocuments(batch);
        allEmbeddings.push(...embeddings);
      }

      return allEmbeddings;
    } catch (error) {
      logger.error('Failed to generate embeddings:', error);
      throw new AIServiceError('Failed to generate embeddings');
    }
  }

  /**
   * Split text into chunks for embedding
   */
  async splitText(text: string): Promise<string[]> {
    try {
      const chunks = await this.splitter.splitText(text);
      return chunks;
    } catch (error) {
      logger.error('Failed to split text:', error);
      throw new AIServiceError('Failed to split text');
    }
  }

  /**
   * Process document: split and generate embeddings
   */
  async processDocument(
    text: string
  ): Promise<Array<{ chunk: string; embedding: number[] }>> {
    try {
      // Split text into chunks
      const chunks = await this.splitText(text);

      logger.info(`Document split into ${chunks.length} chunks`);

      // Generate embeddings for all chunks
      const embeddings = await this.generateEmbeddings(chunks);

      // Combine chunks with their embeddings
      return chunks.map((chunk, index) => ({
        chunk,
        embedding: embeddings[index],
      }));
    } catch (error) {
      logger.error('Failed to process document:', error);
      throw new AIServiceError('Failed to process document');
    }
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  cosineSimilarity(vecA: number[], vecB: number[]): number {
    const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    return dotProduct / (magnitudeA * magnitudeB);
  }
}

export default new EmbeddingService();

