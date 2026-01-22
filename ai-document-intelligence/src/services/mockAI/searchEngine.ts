/**
 * ============================================================================
 * Mock Search Engine
 * ============================================================================
 * 
 * Provides cross-document search functionality with both keyword and
 * semantic search capabilities.
 * 
 * Search Modes:
 * - Keyword: Exact and fuzzy text matching
 * - Semantic: Mock embedding-based similarity (simulates vector search)
 * - Hybrid: Combines both approaches
 * 
 * In a real system:
 * - Keyword search would use an inverted index (Elasticsearch, etc.)
 * - Semantic search would use vector embeddings (OpenAI, Cohere, etc.)
 * - Results would be retrieved from a search backend
 */

import type {
  Document,
  SearchQuery,
  SearchResult,
  SearchMatch,
  ExtractedEntity,
  SearchFilters,
  TopicClassification,
} from '../../types';

/**
 * Executes a search query across all documents.
 */
export function executeSearch(
  query: SearchQuery,
  documents: Document[]
): SearchResult[] {
  if (!query.text.trim()) {
    return [];
  }

  // Filter documents based on status and other criteria
  const filteredDocs = documents.filter(doc => {
    // Status filter
    if (query.filters.documentStatus.length > 0) {
      const status = doc.processingState.status;
      const statusMapping: Record<string, string> = {
        completed: 'completed',
        queued: 'processing',
        parsing: 'processing',
        analyzing: 'processing',
        failed: 'failed',
      };
      if (!query.filters.documentStatus.includes(statusMapping[status] as any)) {
        return false;
      }
    }

    // File type filter
    if (query.filters.fileTypes.length > 0) {
      if (!query.filters.fileTypes.includes(doc.fileType)) {
        return false;
      }
    }

    // Confidence filter (only for completed documents)
    if (doc.analysis) {
      const confidence = doc.analysis.metrics.overallConfidence;
      if (confidence < query.filters.confidenceRange.min ||
          confidence > query.filters.confidenceRange.max) {
        return false;
      }
    }

    return true;
  });

  // Execute search based on mode
  let results: SearchResult[] = [];
  
  switch (query.searchMode) {
    case 'keyword':
      results = keywordSearch(query.text, filteredDocs, query.filters);
      break;
    case 'semantic':
      results = semanticSearch(query.text, filteredDocs, query.filters);
      break;
    case 'hybrid':
      const keywordResults = keywordSearch(query.text, filteredDocs, query.filters);
      const semanticResults = semanticSearch(query.text, filteredDocs, query.filters);
      results = mergeResults(keywordResults, semanticResults);
      break;
  }

  // Sort by relevance
  return results.sort((a, b) => b.relevanceScore - a.relevanceScore);
}

/**
 * Keyword-based search with exact and fuzzy matching.
 */
function keywordSearch(
  queryText: string,
  documents: Document[],
  filters: SearchFilters
): SearchResult[] {
  const results: SearchResult[] = [];
  const searchTerms = queryText.toLowerCase().split(/\s+/).filter(t => t.length > 2);

  documents.forEach(doc => {
    if (!doc.content || doc.processingState.status !== 'completed') {
      return;
    }

    const matches: SearchMatch[] = [];
    const contentLower = doc.content.toLowerCase();
    let relevanceScore = 0;

    // Search in content
    searchTerms.forEach(term => {
      let index = 0;
      while ((index = contentLower.indexOf(term, index)) !== -1) {
        // Extract context around match
        const contextStart = Math.max(0, index - 50);
        const contextEnd = Math.min(doc.content!.length, index + term.length + 50);
        const context = doc.content!.substring(contextStart, contextEnd);
        
        matches.push({
          type: 'text',
          value: term,
          context: `...${context}...`,
          position: { start: index, end: index + term.length },
          highlightRanges: [{ start: index - contextStart, end: index - contextStart + term.length }],
        });
        
        relevanceScore += 10;
        index += term.length;
      }
    });

    // Search in entities
    if (doc.analysis) {
      const entityMatches = searchInEntities(searchTerms, doc.analysis.entities, filters);
      matches.push(...entityMatches);
      relevanceScore += entityMatches.length * 15;
    }

    if (matches.length > 0) {
      // Cap relevance at 100
      relevanceScore = Math.min(100, relevanceScore);
      
      results.push({
        documentId: doc.id,
        documentName: doc.fileName,
        relevanceScore,
        matchType: 'keyword',
        matches: matches.slice(0, 10), // Limit matches shown
        explanation: generateExplanation('keyword', matches, searchTerms),
      });
    }
  });

  return results;
}

/**
 * Semantic search using mock embedding similarity.
 * 
 * In a real system, this would:
 * 1. Generate embedding for query using an embedding model
 * 2. Compare against pre-computed document embeddings
 * 3. Return documents with high cosine similarity
 */
function semanticSearch(
  queryText: string,
  documents: Document[],
  filters: SearchFilters
): SearchResult[] {
  const results: SearchResult[] = [];
  
  // Mock semantic concepts - in reality, these would be from an embedding model
  const semanticConcepts = extractSemanticConcepts(queryText);

  documents.forEach(doc => {
    if (!doc.content || doc.processingState.status !== 'completed' || !doc.analysis) {
      return;
    }

    const matches: SearchMatch[] = [];
    let relevanceScore = 0;

    // Match against document topics
    doc.analysis.topics.forEach((topic: TopicClassification) => {
      const topicMatch = semanticConcepts.some(concept => 
        topic.topic.toLowerCase().includes(concept) ||
        topic.keywords.some((kw: string) => kw.toLowerCase().includes(concept))
      );
      
      if (topicMatch) {
        matches.push({
          type: 'topic',
          value: topic.topic,
          context: `Topic: ${topic.topic} (${topic.keywords.join(', ')})`,
          position: { start: 0, end: 0 },
          highlightRanges: [],
        });
        relevanceScore += topic.confidence * 0.3;
      }
    });

    // Match against entities
    doc.analysis.entities.forEach((entity: ExtractedEntity) => {
      if (semanticConcepts.some(concept => 
        entity.value.toLowerCase().includes(concept) ||
        entity.normalizedValue.toLowerCase().includes(concept)
      )) {
        if (!filters.entityTypes.length || filters.entityTypes.includes(entity.type)) {
          const pos = entity.positions[0];
          matches.push({
            type: 'entity',
            value: entity.value,
            context: pos?.sentenceContext || entity.value,
            position: pos ? { start: pos.startIndex, end: pos.endIndex } : { start: 0, end: 0 },
            highlightRanges: [],
          });
          relevanceScore += 15;
        }
      }
    });

    // Match against summary
    const summaryMatch = semanticConcepts.some(concept =>
      doc.analysis!.summary.text.toLowerCase().includes(concept)
    );
    
    if (summaryMatch) {
      matches.push({
        type: 'concept',
        value: 'Summary Match',
        context: doc.analysis.summary.text.substring(0, 150) + '...',
        position: { start: 0, end: 0 },
        highlightRanges: [],
      });
      relevanceScore += 25;
    }

    if (relevanceScore > 0) {
      relevanceScore = Math.min(100, relevanceScore);
      
      results.push({
        documentId: doc.id,
        documentName: doc.fileName,
        relevanceScore,
        matchType: 'semantic',
        matches: matches.slice(0, 10),
        explanation: generateExplanation('semantic', matches, semanticConcepts),
      });
    }
  });

  return results;
}

/**
 * Extracts semantic concepts from query for similarity matching.
 */
function extractSemanticConcepts(query: string): string[] {
  const concepts: string[] = [];
  const queryLower = query.toLowerCase();
  
  // Extract individual terms
  const terms = queryLower.split(/\s+/).filter(t => t.length > 2);
  concepts.push(...terms);
  
  // Add related concepts (mock semantic expansion)
  const conceptExpansion: Record<string, string[]> = {
    'revenue': ['sales', 'income', 'earnings', 'profit'],
    'growth': ['increase', 'expansion', 'rise', 'improvement'],
    'employee': ['staff', 'team', 'workforce', 'personnel'],
    'customer': ['client', 'user', 'consumer', 'buyer'],
    'technology': ['tech', 'digital', 'software', 'platform'],
    'risk': ['threat', 'challenge', 'concern', 'danger'],
    'partnership': ['collaboration', 'alliance', 'joint venture'],
    'innovation': ['new', 'novel', 'breakthrough', 'advancement'],
  };
  
  terms.forEach(term => {
    if (conceptExpansion[term]) {
      concepts.push(...conceptExpansion[term]);
    }
  });
  
  return [...new Set(concepts)];
}

/**
 * Searches within extracted entities.
 */
function searchInEntities(
  terms: string[],
  entities: ExtractedEntity[],
  filters: SearchFilters
): SearchMatch[] {
  const matches: SearchMatch[] = [];
  
  entities.forEach(entity => {
    // Apply entity type filter
    if (filters.entityTypes.length > 0 && !filters.entityTypes.includes(entity.type)) {
      return;
    }
    
    const entityValueLower = entity.value.toLowerCase();
    
    if (terms.some(term => entityValueLower.includes(term))) {
      const pos = entity.positions[0];
      matches.push({
        type: 'entity',
        value: entity.value,
        context: pos?.sentenceContext || entity.value,
        position: pos ? { start: pos.startIndex, end: pos.endIndex } : { start: 0, end: 0 },
        highlightRanges: [],
      });
    }
  });
  
  return matches;
}

/**
 * Merges results from keyword and semantic search.
 */
function mergeResults(
  keywordResults: SearchResult[],
  semanticResults: SearchResult[]
): SearchResult[] {
  const merged = new Map<string, SearchResult>();
  
  // Add keyword results
  keywordResults.forEach(result => {
    merged.set(result.documentId, result);
  });
  
  // Merge semantic results
  semanticResults.forEach(result => {
    const existing = merged.get(result.documentId);
    if (existing) {
      // Combine scores and matches
      merged.set(result.documentId, {
        ...existing,
        relevanceScore: Math.min(100, (existing.relevanceScore + result.relevanceScore) / 1.5),
        matches: [...existing.matches, ...result.matches].slice(0, 15),
        explanation: `${existing.explanation} Additionally, ${result.explanation}`,
      });
    } else {
      merged.set(result.documentId, result);
    }
  });
  
  return Array.from(merged.values());
}

/**
 * Generates human-readable explanation for search results.
 */
function generateExplanation(
  mode: 'keyword' | 'semantic',
  matches: SearchMatch[],
  terms: string[]
): string {
  const textMatches = matches.filter(m => m.type === 'text').length;
  const entityMatches = matches.filter(m => m.type === 'entity').length;
  const topicMatches = matches.filter(m => m.type === 'topic').length;
  
  const parts: string[] = [];
  
  if (textMatches > 0) {
    parts.push(`${textMatches} text match${textMatches > 1 ? 'es' : ''}`);
  }
  if (entityMatches > 0) {
    parts.push(`${entityMatches} entity match${entityMatches > 1 ? 'es' : ''}`);
  }
  if (topicMatches > 0) {
    parts.push(`${topicMatches} related topic${topicMatches > 1 ? 's' : ''}`);
  }
  
  if (mode === 'semantic') {
    return `Semantically related: Found ${parts.join(', ')} for concepts: "${terms.slice(0, 3).join('", "')}"`;
  }
  
  return `Found ${parts.join(', ')} for keywords: "${terms.slice(0, 3).join('", "')}"`;
}
