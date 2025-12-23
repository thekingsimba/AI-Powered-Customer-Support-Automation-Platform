/**
 * Knowledge Base Ingestion Script
 * Ingests documents into the vector store
 */

import fs from 'fs';
import path from 'path';
import { vectorStoreService } from '../services/ai';
import { KnowledgeBaseType } from '../types';
import logger from '../utils/logger';
import { connectDatabase } from '../config/database';

interface DocumentToIngest {
  title: string;
  content: string;
  type: KnowledgeBaseType;
  tags?: string[];
}

async function ingestDocuments(filePath: string): Promise<void> {
  try {
    // Connect to database
    await connectDatabase();

    logger.info('Reading documents from file', { filePath });

    // Read documents from file
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const documents: DocumentToIngest[] = JSON.parse(fileContent);

    logger.info(`Found ${documents.length} documents to ingest`);

    // Ingest each document
    for (let i = 0; i < documents.length; i++) {
      const doc = documents[i];
      logger.info(`Ingesting document ${i + 1}/${documents.length}: ${doc.title}`);

      await vectorStoreService.ingestDocument({
        title: doc.title,
        content: doc.content,
        type: doc.type,
        tags: doc.tags || [],
      });

      logger.info(`✅ Document ingested: ${doc.title}`);
    }

    logger.info('🎉 All documents ingested successfully');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Ingestion failed:', error);
    process.exit(1);
  }
}

// Get file path from command line arguments
const filePath = process.argv[2];

if (!filePath) {
  console.error('Usage: npm run ingest:kb <path-to-json-file>');
  console.error('\nExample JSON format:');
  console.error(
    JSON.stringify(
      [
        {
          title: 'How to reset password',
          content: 'Step-by-step guide...',
          type: 'faq',
          tags: ['password', 'account'],
        },
      ],
      null,
      2
    )
  );
  process.exit(1);
}

const absolutePath = path.resolve(filePath);

if (!fs.existsSync(absolutePath)) {
  console.error(`File not found: ${absolutePath}`);
  process.exit(1);
}

// Run ingestion
ingestDocuments(absolutePath);

