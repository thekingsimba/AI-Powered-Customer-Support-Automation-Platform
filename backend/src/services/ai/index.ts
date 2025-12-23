/**
 * AI Services Index
 * Central export for all AI-related services
 */

import embeddingService from './embedding.service';
import vectorStoreService from './vector-store.service';
import ragService from './rag.service';
import sentimentService from './sentiment.service';
import classifierService from './classifier.service';

export {
  embeddingService,
  vectorStoreService,
  ragService,
  sentimentService,
  classifierService,
};

export default {
  embedding: embeddingService,
  vectorStore: vectorStoreService,
  rag: ragService,
  sentiment: sentimentService,
  classifier: classifierService,
};

