/**
 * Vector Store Service
 * Manages Pinecone vector database operations
 */

import { v4 as uuidv4 } from 'uuid';
import { getPineconeIndex } from '../../config/pinecone';
import embeddingService from './embedding.service';
import { KnowledgeBase } from '../../models';
import { KnowledgeBaseType, ISourceDocument } from '../../types';
import logger from '../../utils/logger';
import { AIServiceError } from '../../utils/errors';
import config from '../../config';

export class VectorStoreService {
  /**
   * Ingest document into vector store
   */
  async ingestDocument(data: {
    title: string;
    content: string;
    type: KnowledgeBaseType;
    tags?: string[];
    metadata?: Record<string, any>;
  }): Promise<KnowledgeBase> {
    try {
      // Process document (split and embed)
      const processedChunks = await embeddingService.processDocument(data.content);

      logger.info(`Ingesting ${processedChunks.length} chunks into vector store`);

      // Get Pinecone index
      const index = await getPineconeIndex();

      // Prepare vectors for Pinecone
      const vectors = processedChunks.map((chunk, idx) => ({
        id: `${uuidv4()}-${idx}`,
        values: chunk.embedding,
        metadata: {
          text: chunk.chunk,
          title: data.title,
          type: data.type,
          tags: data.tags || [],
          chunkIndex: idx,
          totalChunks: processedChunks.length,
          ...data.metadata,
        },
      }));

      // Upsert to Pinecone in batches
      const batchSize = 100;
      for (let i = 0; i < vectors.length; i += batchSize) {
        const batch = vectors.slice(i, i + batchSize);
        await index.upsert(batch);
      }

      logger.info(`Successfully upserted ${vectors.length} vectors to Pinecone`);

      // Save to database
      const kbEntry = await KnowledgeBase.create({
        id: uuidv4(),
        title: data.title,
        content: data.content,
        type: data.type,
        embedding_id: vectors[0].id.split('-')[0], // Use base ID
        tags: data.tags || [],
        metadata: {
          ...data.metadata,
          chunkCount: processedChunks.length,
          vectorIds: vectors.map((v) => v.id),
        },
        is_active: true,
      });

      logger.info('Document ingested successfully', { kbId: kbEntry.id });

      return kbEntry;
    } catch (error) {
      logger.error('Failed to ingest document:', error);
      throw new AIServiceError('Failed to ingest document into vector store');
    }
  }

  /**
   * Search for similar documents
   */
  async search(
    query: string,
    topK: number = config.rag.topK,
    filter?: Record<string, any>
  ): Promise<ISourceDocument[]> {
    try {
      // Generate query embedding
      const queryEmbedding = await embeddingService.generateEmbedding(query);

      // Get Pinecone index
      const index = await getPineconeIndex();

      // Search Pinecone
      const searchResults = await index.query({
        vector: queryEmbedding,
        topK,
        includeMetadata: true,
        filter,
      });

      logger.info(`Found ${searchResults.matches.length} similar documents`);

      // Transform results to ISourceDocument
      const documents: ISourceDocument[] = searchResults.matches.map((match) => ({
        id: match.id,
        content: (match.metadata?.text as string) || '',
        title: (match.metadata?.title as string) || '',
        type: (match.metadata?.type as KnowledgeBaseType) || KnowledgeBaseType.ARTICLE,
        score: match.score || 0,
        metadata: match.metadata || {},
      }));

      return documents;
    } catch (error) {
      logger.error('Vector search failed:', error);
      throw new AIServiceError('Failed to search vector store');
    }
  }

  /**
   * Delete document from vector store
   */
  async deleteDocument(embeddingId: string): Promise<void> {
    try {
      // Get KB entry
      const kbEntry = await KnowledgeBase.findOne({
        where: { embedding_id: embeddingId },
      });

      if (!kbEntry) {
        logger.warn('KB entry not found for deletion', { embeddingId });
        return;
      }

      // Get vector IDs from metadata
      const vectorIds = kbEntry.metadata?.vectorIds as string[];

      if (vectorIds && vectorIds.length > 0) {
        // Get Pinecone index
        const index = await getPineconeIndex();

        // Delete from Pinecone
        await index.deleteMany(vectorIds);

        logger.info(`Deleted ${vectorIds.length} vectors from Pinecone`);
      }

      // Delete from database
      await kbEntry.destroy();

      logger.info('Document deleted successfully', { embeddingId });
    } catch (error) {
      logger.error('Failed to delete document:', error);
      throw new AIServiceError('Failed to delete document from vector store');
    }
  }

  /**
   * Update document in vector store
   */
  async updateDocument(
    embeddingId: string,
    data: {
      title?: string;
      content?: string;
      tags?: string[];
      metadata?: Record<string, any>;
    }
  ): Promise<KnowledgeBase> {
    try {
      // Delete old version
      await this.deleteDocument(embeddingId);

      // Get original KB entry for type
      const originalEntry = await KnowledgeBase.findOne({
        where: { embedding_id: embeddingId },
      });

      // Ingest new version
      const updatedEntry = await this.ingestDocument({
        title: data.title || originalEntry?.title || '',
        content: data.content || originalEntry?.content || '',
        type: originalEntry?.type || KnowledgeBaseType.ARTICLE,
        tags: data.tags || originalEntry?.tags,
        metadata: data.metadata || originalEntry?.metadata,
      });

      logger.info('Document updated successfully', { embeddingId });

      return updatedEntry;
    } catch (error) {
      logger.error('Failed to update document:', error);
      throw new AIServiceError('Failed to update document in vector store');
    }
  }

  /**
   * Get statistics about the vector store
   */
  async getStats(): Promise<{
    totalDocuments: number;
    totalChunks: number;
    byType: Record<string, number>;
  }> {
    try {
      const allDocs = await KnowledgeBase.findAll({
        where: { is_active: true },
      });

      const totalChunks = allDocs.reduce(
        (sum, doc) => sum + (doc.metadata?.chunkCount || 0),
        0
      );

      const byType = allDocs.reduce((acc, doc) => {
        acc[doc.type] = (acc[doc.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return {
        totalDocuments: allDocs.length,
        totalChunks,
        byType,
      };
    } catch (error) {
      logger.error('Failed to get vector store stats:', error);
      throw new AIServiceError('Failed to get vector store statistics');
    }
  }
}

export default new VectorStoreService();

