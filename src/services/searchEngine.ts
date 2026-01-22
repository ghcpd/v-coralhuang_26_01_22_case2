/**
 * Search Engine for Cross-Document Intelligence
 * 
 * Provides:
 * - Keyword-based search
 * - Semantic/concept-based similarity (mocked)
 * - Multi-dimensional filtering
 * - Relevance scoring with explanations
 */

import { Document, SearchQuery, SearchResult, EntityType } from '../types';

/**
 * Perform search across all documents
 */
export function performSearch(documents: Document[], query: SearchQuery): SearchResult[] {
  const results: SearchResult[] = [];

  for (const doc of documents) {
    // Only search completed documents
    if (doc.state !== 'completed' || !doc.content) continue;

    // Apply filters
    if (!matchesFilters(doc, query.filters)) continue;

    // Calculate relevance
    const relevanceScore = calculateRelevance(doc, query);
    
    if (relevanceScore > 0) {
      const matchedEntities = findMatchedEntities(doc, query);
      const matchedConcepts = findMatchedConcepts(doc, query);
      const snippet = extractRelevantSnippet(doc, query);
      const explanation = generateExplanation(relevanceScore, matchedEntities, matchedConcepts);

      results.push({
        documentId: doc.id,
        relevanceScore,
        matchedEntities,
        matchedConcepts,
        explanation,
        snippet,
      });
    }
  }

  // Sort by relevance
  return results.sort((a, b) => b.relevanceScore - a.relevanceScore);
}

/**
 * Check if document matches filter criteria
 */
function matchesFilters(doc: Document, filters: SearchQuery['filters']): boolean {
  // Entity type filter
  if (filters.entityTypes && filters.entityTypes.length > 0) {
    const docEntityTypes = new Set(doc.entities?.map(e => e.type) || []);
    const hasMatchingType = filters.entityTypes.some(type => docEntityTypes.has(type));
    if (!hasMatchingType) return false;
  }

  // State filter
  if (filters.states && filters.states.length > 0) {
    if (!filters.states.includes(doc.state)) return false;
  }

  // Confidence range filter
  if (filters.confidenceRange) {
    const [min, max] = filters.confidenceRange;
    const docConfidence = doc.summary?.overallConfidence || 0;
    if (docConfidence < min || docConfidence > max) return false;
  }

  // Date range filter
  if (filters.dateRange) {
    const [start, end] = filters.dateRange;
    if (doc.uploadedAt < start || doc.uploadedAt > end) return false;
  }

  return true;
}

/**
 * Calculate relevance score for a document
 */
function calculateRelevance(doc: Document, query: SearchQuery): number {
  const keyword = query.keyword.toLowerCase();
  const content = doc.content?.toLowerCase() || '';
  const name = doc.name.toLowerCase();

  let score = 0;

  // Exact phrase match in content (highest weight)
  const exactMatches = (content.match(new RegExp(keyword, 'g')) || []).length;
  score += exactMatches * 15;

  // Word matches
  const keywords = keyword.split(/\s+/);
  for (const word of keywords) {
    const wordMatches = (content.match(new RegExp(`\\b${word}\\b`, 'g')) || []).length;
    score += wordMatches * 5;
  }

  // Filename match (high weight)
  if (name.includes(keyword)) {
    score += 30;
  }

  // Entity matches
  const entityMatches = (doc.entities || []).filter(e => 
    e.text.toLowerCase().includes(keyword)
  ).length;
  score += entityMatches * 20;

  // Summary matches
  if (doc.summary) {
    if (doc.summary.executiveSummary.toLowerCase().includes(keyword)) {
      score += 25;
    }
    const findingMatches = doc.summary.keyFindings.filter(f => 
      f.text.toLowerCase().includes(keyword)
    ).length;
    score += findingMatches * 15;
  }

  // Semantic similarity (mocked)
  if (query.semanticEnabled) {
    const semanticBonus = calculateSemanticSimilarity(content, keyword);
    score += semanticBonus;
  }

  return Math.min(100, score);
}

/**
 * Mock semantic similarity calculation
 * In production: Use vector embeddings and cosine similarity
 */
function calculateSemanticSimilarity(content: string, keyword: string): number {
  // Simple concept mapping for demo
  const conceptMap: Record<string, string[]> = {
    'financial': ['revenue', 'profit', 'cost', 'budget', 'investment', 'earnings'],
    'security': ['breach', 'attack', 'threat', 'vulnerability', 'incident', 'risk'],
    'ai': ['artificial intelligence', 'machine learning', 'neural', 'algorithm', 'model'],
    'legal': ['contract', 'agreement', 'compliance', 'regulation', 'merger', 'acquisition'],
  };

  for (const [concept, relatedTerms] of Object.entries(conceptMap)) {
    if (keyword.toLowerCase().includes(concept)) {
      for (const term of relatedTerms) {
        if (content.includes(term)) {
          return 10; // Semantic bonus
        }
      }
    }
  }

  return 0;
}

/**
 * Find entities that match the search query
 */
function findMatchedEntities(doc: Document, query: SearchQuery): string[] {
  const keyword = query.keyword.toLowerCase();
  return (doc.entities || [])
    .filter(e => e.text.toLowerCase().includes(keyword))
    .map(e => e.id);
}

/**
 * Find semantic concepts that match (mocked)
 */
function findMatchedConcepts(doc: Document, query: SearchQuery): string[] {
  const keyword = query.keyword.toLowerCase();
  const concepts: string[] = [];

  if (query.semanticEnabled) {
    const content = doc.content?.toLowerCase() || '';
    
    if (keyword.includes('financial') || keyword.includes('money')) {
      if (content.includes('revenue') || content.includes('budget')) {
        concepts.push('Financial Performance');
      }
    }
    
    if (keyword.includes('security') || keyword.includes('risk')) {
      if (content.includes('breach') || content.includes('threat')) {
        concepts.push('Security & Risk');
      }
    }
    
    if (keyword.includes('ai') || keyword.includes('intelligence')) {
      if (content.includes('artificial intelligence') || content.includes('machine learning')) {
        concepts.push('AI & Technology');
      }
    }
  }

  return concepts;
}

/**
 * Extract relevant snippet from document
 */
function extractRelevantSnippet(doc: Document, query: SearchQuery): string {
  const content = doc.content || '';
  const keyword = query.keyword.toLowerCase();
  const lowerContent = content.toLowerCase();

  // Find first occurrence of keyword
  const index = lowerContent.indexOf(keyword);
  
  if (index === -1) {
    // Return beginning of document
    return content.substring(0, 200) + '...';
  }

  // Extract context around keyword
  const start = Math.max(0, index - 100);
  const end = Math.min(content.length, index + keyword.length + 100);
  
  let snippet = content.substring(start, end);
  
  // Add ellipsis
  if (start > 0) snippet = '...' + snippet;
  if (end < content.length) snippet = snippet + '...';

  // Highlight keyword
  const regex = new RegExp(`(${keyword})`, 'gi');
  snippet = snippet.replace(regex, '<mark>$1</mark>');

  return snippet;
}

/**
 * Generate human-readable explanation for relevance
 */
function generateExplanation(
  score: number,
  matchedEntities: string[],
  matchedConcepts: string[]
): string {
  const parts: string[] = [];

  if (score > 80) {
    parts.push('High relevance match');
  } else if (score > 50) {
    parts.push('Moderate relevance');
  } else {
    parts.push('Low relevance');
  }

  if (matchedEntities.length > 0) {
    parts.push(`${matchedEntities.length} matching entities`);
  }

  if (matchedConcepts.length > 0) {
    parts.push(`Related concepts: ${matchedConcepts.join(', ')}`);
  }

  return parts.join(' • ');
}
