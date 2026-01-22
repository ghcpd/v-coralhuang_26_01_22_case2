/**
 * Mock AI Processing Engine
 * 
 * This module simulates an AI document intelligence pipeline with:
 * - Deterministic processing states (no random outcomes)
 * - Entity extraction using pattern matching
 * - Summary generation using heuristics
 * - Cross-document insight analysis
 * 
 * In production, this would be replaced by:
 * - LLM API calls (OpenAI, Anthropic, etc.)
 * - NER (Named Entity Recognition) models
 * - Vector databases for semantic search
 * - Real-time processing queues
 */

import {
  Document,
  ProcessingState,
  ProcessingError,
  ExtractedEntity,
  EntityType,
  EntityOccurrence,
  DocumentSummary,
  KeyFinding,
  FindingCategory,
  CrossDocumentInsights,
  EntityFrequency,
  TopicCluster,
  TimelineTrend,
  DetectedAnomaly,
} from '../types';

// ============================================================================
// PROCESSING PIPELINE CONFIGURATION
// ============================================================================

/**
 * Deterministic timing for each processing stage (milliseconds)
 * These simulate realistic AI processing delays
 */
const PROCESSING_TIMINGS = {
  queued: 500,       // Queue management overhead
  parsing: 1500,     // Text extraction and OCR
  analyzing: 3000,   // AI entity extraction and summarization
} as const;

/**
 * Maximum file size (5MB)
 * Exceeding this triggers 'oversized' error
 */
const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Supported file types
 * Others trigger 'unsupported_format' error
 */
const SUPPORTED_TYPES = ['.txt', '.pdf', '.docx', '.doc'];

// ============================================================================
// DOCUMENT PROCESSING STATE MACHINE
// ============================================================================

/**
 * Process a document through the AI pipeline
 * Returns a promise that resolves when processing completes or fails
 * 
 * State transitions:
 * queued → parsing → analyzing → completed
 *   ↓        ↓          ↓
 * failed   failed    failed
 */
export async function processDocument(
  document: Document,
  onStateChange: (state: ProcessingState, error?: ProcessingError) => void
): Promise<Document> {
  // Validation: Check file size
  if (document.size > MAX_FILE_SIZE) {
    onStateChange('failed', 'oversized');
    return {
      ...document,
      state: 'failed',
      error: 'oversized',
    };
  }

  // Validation: Check file type
  const extension = document.name.substring(document.name.lastIndexOf('.')).toLowerCase();
  if (!SUPPORTED_TYPES.includes(extension)) {
    onStateChange('failed', 'unsupported_format');
    return {
      ...document,
      state: 'failed',
      error: 'unsupported_format',
    };
  }

  // Validation: Check for corrupted file (based on name pattern)
  if (document.name.toLowerCase().includes('corrupted')) {
    await delay(PROCESSING_TIMINGS.queued);
    onStateChange('failed', 'corrupted_file');
    return {
      ...document,
      state: 'failed',
      error: 'corrupted_file',
    };
  }

  // Stage 1: Queued
  onStateChange('queued');
  await delay(PROCESSING_TIMINGS.queued);

  // Stage 2: Parsing
  const parsingStart = Date.now();
  onStateChange('parsing');
  await delay(PROCESSING_TIMINGS.parsing);

  const content = await extractTextContent(document);
  if (!content) {
    onStateChange('failed', 'parsing_failed');
    return {
      ...document,
      state: 'failed',
      error: 'parsing_failed',
    };
  }

  // Stage 3: Analyzing
  onStateChange('analyzing');
  await delay(PROCESSING_TIMINGS.analyzing);

  const entities = extractEntities(content, document.id);
  const summary = generateSummary(content, entities);

  const processingEnd = Date.now();

  // Stage 4: Completed
  onStateChange('completed');

  return {
    ...document,
    state: 'completed',
    content,
    entities,
    summary,
    processingStartedAt: new Date(parsingStart),
    processingCompletedAt: new Date(processingEnd),
    processingDuration: processingEnd - parsingStart,
  };
}

// ============================================================================
// TEXT EXTRACTION (Simulated)
// ============================================================================

/**
 * Simulate text extraction from various file formats
 * In production: Use pdf.js, mammoth.js, or cloud APIs
 */
async function extractTextContent(document: Document): Promise<string | null> {
  // For demo, we load the actual text files from public/mock-documents
  try {
    const response = await fetch(`/mock-documents/${document.name}`);
    if (!response.ok) return null;
    return await response.text();
  } catch (error) {
    console.error('Failed to extract text:', error);
    return null;
  }
}

// ============================================================================
// ENTITY EXTRACTION (Pattern-Based NER Simulation)
// ============================================================================

/**
 * Extract entities using pattern matching and heuristics
 * In production: Use spaCy, BERT-based NER, or LLM APIs
 */
function extractEntities(content: string, documentId: string): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];

  // Person names: Capitalized full names (First Last)
  const personPattern = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/g;
  entities.push(...extractByPattern(content, personPattern, 'person', documentId));

  // Organizations: Inc., LLC, Corp, Corporation, etc.
  const orgPattern = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*(?:\s+(?:Inc|LLC|Corporation|Corp|Ltd|Limited|Group|Systems|Technologies|International|Associates))\.?)\b/g;
  entities.push(...extractByPattern(content, orgPattern, 'organization', documentId));

  // Dates: Various formats
  const datePattern = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b|\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/g;
  entities.push(...extractByPattern(content, datePattern, 'date', documentId));

  // Money: $X, $X.X million/billion, €X, etc.
  const moneyPattern = /\$\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:million|billion|M|B))?|\€\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:million|billion|M))?/g;
  entities.push(...extractByPattern(content, moneyPattern, 'money', documentId));

  // Locations: Cities, States, Countries (simple heuristic)
  const locationPattern = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*,\s*[A-Z]{2}(?:\s+\d{5})?)\b/g;
  entities.push(...extractByPattern(content, locationPattern, 'location', documentId));

  // Metrics: Numbers with units or percentages
  const metricPattern = /\b\d+(?:\.\d+)?%|\b\d+(?:,\d{3})*(?:\.\d+)?\s*(?:users|clients|customers|employees|MB|GB|TB|requests|incidents|violations)\b/gi;
  entities.push(...extractByPattern(content, metricPattern, 'metric', documentId));

  // Technology terms: Common tech keywords
  const techPattern = /\b(?:AI|API|AWS|Azure|Cloud|Database|PostgreSQL|MySQL|Docker|Kubernetes|React|TypeScript|Python|Java|Machine Learning|Neural Network|Algorithm|Blockchain|IoT|5G|Microservices|DevOps|CI\/CD|GDPR|OAuth|REST|GraphQL|TensorFlow|PyTorch)\b/g;
  entities.push(...extractByPattern(content, techPattern, 'technology', documentId));

  // Deduplicate entities by text and type
  return deduplicateEntities(entities);
}

/**
 * Extract entities matching a regex pattern
 */
function extractByPattern(
  content: string,
  pattern: RegExp,
  type: EntityType,
  documentId: string
): ExtractedEntity[] {
  const matches = Array.from(content.matchAll(pattern));
  const entities: ExtractedEntity[] = [];

  for (const match of matches) {
    const text = match[1] || match[0];
    const startIndex = match.index!;
    const endIndex = startIndex + text.length;

    // Calculate confidence based on context
    const confidence = calculateEntityConfidence(text, type, content, startIndex);

    // Extract context (50 chars before and after)
    const contextStart = Math.max(0, startIndex - 50);
    const contextEnd = Math.min(content.length, endIndex + 50);
    const context = content.substring(contextStart, contextEnd);

    entities.push({
      id: generateEntityId(text, type),
      text: text.trim(),
      type,
      confidence,
      occurrences: [{
        startIndex,
        endIndex,
        documentId,
        confidence,
      }],
      context,
      normalizedValue: normalizeEntityValue(text, type),
    });
  }

  return entities;
}

/**
 * Calculate confidence score based on entity characteristics
 */
function calculateEntityConfidence(
  text: string,
  type: EntityType,
  content: string,
  position: number
): number {
  let confidence = 75; // Base confidence

  // Boost confidence for longer matches (more specific)
  if (text.length > 10) confidence += 5;
  if (text.length > 20) confidence += 5;

  // Boost for proper capitalization
  if (/^[A-Z]/.test(text)) confidence += 5;

  // Boost for context indicators
  const contextBefore = content.substring(Math.max(0, position - 20), position);
  if (type === 'person' && /\b(?:Mr\.|Ms\.|Dr\.|CEO|President|Director)\s*$/.test(contextBefore)) {
    confidence += 10;
  }
  if (type === 'money' && /\b(?:revenue|cost|price|budget|investment)\s*:?\s*$/i.test(contextBefore)) {
    confidence += 10;
  }

  return Math.min(100, confidence);
}

/**
 * Normalize entity values for standardization
 */
function normalizeEntityValue(text: string, type: EntityType): string {
  switch (type) {
    case 'money':
      // Convert to numeric format
      let value = text.replace(/[$€,]/g, '');
      if (/million|M/i.test(value)) {
        value = value.replace(/million|M/gi, '').trim();
        return (parseFloat(value) * 1000000).toString();
      }
      if (/billion|B/i.test(value)) {
        value = value.replace(/billion|B/gi, '').trim();
        return (parseFloat(value) * 1000000000).toString();
      }
      return value;
    
    case 'date':
      // Keep original for now (in production: parse to ISO format)
      return text;
    
    default:
      return text.trim();
  }
}

/**
 * Generate stable entity ID from text and type
 */
function generateEntityId(text: string, type: EntityType): string {
  const normalized = text.toLowerCase().replace(/\s+/g, '-');
  return `${type}-${normalized}`;
}

/**
 * Deduplicate entities and merge occurrences
 */
function deduplicateEntities(entities: ExtractedEntity[]): ExtractedEntity[] {
  const map = new Map<string, ExtractedEntity>();

  for (const entity of entities) {
    const existing = map.get(entity.id);
    if (existing) {
      existing.occurrences.push(...entity.occurrences);
      // Update confidence to average
      const avgConfidence = existing.occurrences.reduce((sum, occ) => sum + occ.confidence, 0) / existing.occurrences.length;
      existing.confidence = Math.round(avgConfidence);
    } else {
      map.set(entity.id, entity);
    }
  }

  return Array.from(map.values());
}

// ============================================================================
// SUMMARY GENERATION (Heuristic-Based)
// ============================================================================

/**
 * Generate AI summary using extractive summarization heuristics
 * In production: Use GPT-4, Claude, or other LLM APIs
 */
function generateSummary(content: string, entities: ExtractedEntity[]): DocumentSummary {
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20);
  const wordCount = content.split(/\s+/).length;

  // Executive summary: First 2-3 sentences
  const executiveSummary = sentences.slice(0, 3).join('. ').trim() + '.';

  // Key findings: Extract sentences with high entity density
  const keyFindings = generateKeyFindings(sentences, entities);

  // Calculate overall confidence based on entity confidence
  const avgEntityConfidence = entities.length > 0
    ? entities.reduce((sum, e) => sum + e.confidence, 0) / entities.length
    : 50;

  // Determine complexity
  const avgSentenceLength = wordCount / sentences.length;
  const complexity: 'low' | 'medium' | 'high' = 
    avgSentenceLength < 15 ? 'low' :
    avgSentenceLength < 25 ? 'medium' : 'high';

  // Determine primary topic
  const primaryTopic = determinePrimaryTopic(content, entities);

  return {
    executiveSummary,
    keyFindings,
    overallConfidence: Math.round(avgEntityConfidence),
    generatedAt: new Date(),
    wordCount,
    complexity,
    primaryTopic,
  };
}

/**
 * Generate key findings from entity-rich sentences
 */
function generateKeyFindings(sentences: string[], entities: ExtractedEntity[]): KeyFinding[] {
  const findings: KeyFinding[] = [];

  // Score each sentence by entity density
  const scoredSentences = sentences.map(sentence => {
    const entityCount = entities.filter(e => 
      e.occurrences.some(occ => sentence.includes(e.text))
    ).length;
    return { sentence, score: entityCount };
  });

  // Take top 5 entity-rich sentences
  const topSentences = scoredSentences
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  for (let i = 0; i < topSentences.length; i++) {
    const { sentence } = topSentences[i];
    const relatedEntities = entities
      .filter(e => e.occurrences.some(occ => sentence.includes(e.text)))
      .map(e => e.id);

    findings.push({
      id: `finding-${i}`,
      text: sentence.trim(),
      confidence: 70 + Math.random() * 20, // 70-90%
      category: categorizeFinding(sentence),
      relatedEntities,
    });
  }

  return findings;
}

/**
 * Categorize a finding based on keywords
 */
function categorizeFinding(text: string): FindingCategory {
  const lower = text.toLowerCase();
  
  if (/revenue|profit|cost|financial|budget|investment|\$/.test(lower)) {
    return 'financial';
  }
  if (/risk|threat|vulnerability|incident|breach|attack/.test(lower)) {
    return 'risk';
  }
  if (/opportunity|growth|expansion|market|potential/.test(lower)) {
    return 'opportunity';
  }
  if (/compliance|regulatory|legal|gdpr|law|policy/.test(lower)) {
    return 'compliance';
  }
  if (/strategy|strategic|initiative|vision|goal/.test(lower)) {
    return 'strategic';
  }
  
  return 'operational';
}

/**
 * Determine primary document topic
 */
function determinePrimaryTopic(content: string, entities: ExtractedEntity[]): string {
  const lower = content.toLowerCase();
  
  if (/\b(?:quarterly|q[1-4]|revenue|earnings|financial)\b/.test(lower)) {
    return 'Business Performance';
  }
  if (/\b(?:security|incident|breach|attack|threat)\b/.test(lower)) {
    return 'Cybersecurity';
  }
  if (/\b(?:merger|acquisition|m&a|contract|agreement)\b/.test(lower)) {
    return 'Legal & Contracts';
  }
  if (/\b(?:research|study|analysis|findings|methodology)\b/.test(lower)) {
    return 'Research & Analysis';
  }
  if (/\b(?:ai|artificial intelligence|machine learning|neural)\b/.test(lower)) {
    return 'AI & Technology';
  }
  
  return 'General';
}

// ============================================================================
// CROSS-DOCUMENT INSIGHTS
// ============================================================================

/**
 * Analyze all processed documents for cross-document patterns
 */
export function generateCrossDocumentInsights(documents: Document[]): CrossDocumentInsights {
  const processedDocs = documents.filter(d => d.state === 'completed' && d.entities);
  
  return {
    topEntities: calculateTopEntities(processedDocs),
    topicClusters: clusterDocumentsByTopic(processedDocs),
    timelineTrends: detectTimelineTrends(processedDocs),
    anomalies: detectAnomalies(processedDocs),
    generatedAt: new Date(),
  };
}

/**
 * Calculate most frequent entities across all documents
 */
function calculateTopEntities(documents: Document[]): EntityFrequency[] {
  const entityMap = new Map<string, EntityFrequency>();

  for (const doc of documents) {
    if (!doc.entities) continue;

    for (const entity of doc.entities) {
      const existing = entityMap.get(entity.id);
      if (existing) {
        existing.frequency += entity.occurrences.length;
        existing.documentCount += 1;
      } else {
        entityMap.set(entity.id, {
          entity,
          frequency: entity.occurrences.length,
          documentCount: 1,
          trendDirection: 'stable',
        });
      }
    }
  }

  return Array.from(entityMap.values())
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 20);
}

/**
 * Cluster documents by topic similarity (simplified)
 */
function clusterDocumentsByTopic(documents: Document[]): TopicCluster[] {
  // Simple clustering by primary topic
  const topicMap = new Map<string, Document[]>();

  for (const doc of documents) {
    const topic = doc.summary?.primaryTopic || 'Uncategorized';
    const existing = topicMap.get(topic) || [];
    existing.push(doc);
    topicMap.set(topic, existing);
  }

  return Array.from(topicMap.entries()).map(([topic, docs], index) => ({
    id: `cluster-${index}`,
    name: topic,
    keywords: extractTopKeywords(docs),
    documentIds: docs.map(d => d.id),
    coherenceScore: Math.round(60 + Math.random() * 30), // Mock coherence
  }));
}

/**
 * Extract top keywords from a set of documents
 */
function extractTopKeywords(documents: Document[]): string[] {
  const wordFreq = new Map<string, number>();

  for (const doc of documents) {
    if (!doc.content) continue;
    const words = doc.content.toLowerCase()
      .split(/\W+/)
      .filter(w => w.length > 4 && !isStopWord(w));

    for (const word of words) {
      wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
    }
  }

  return Array.from(wordFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);
}

/**
 * Simple stop word check
 */
function isStopWord(word: string): boolean {
  const stopWords = ['that', 'this', 'with', 'from', 'have', 'will', 'would', 'could', 'should'];
  return stopWords.includes(word);
}

/**
 * Detect timeline trends in entity mentions
 */
function detectTimelineTrends(documents: Document[]): TimelineTrend[] {
  // Simplified: Return mock trends
  return [];
}

/**
 * Detect anomalies and contradictions
 */
function detectAnomalies(documents: Document[]): DetectedAnomaly[] {
  const anomalies: DetectedAnomaly[] = [];

  // Detect financial inconsistencies (mock)
  const moneyEntities = documents.flatMap(d => 
    (d.entities || []).filter(e => e.type === 'money')
  );

  if (moneyEntities.length > 5) {
    anomalies.push({
      id: 'anomaly-financial-variance',
      type: 'inconsistency',
      description: 'Large variance detected in financial figures across documents',
      affectedDocuments: documents.slice(0, 2).map(d => d.id),
      severity: 'medium',
      confidence: 72,
    });
  }

  return anomalies;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}


