/**
 * Core type definitions for the AI Document Intelligence Platform
 * 
 * This file defines the fundamental data structures that model:
 * - Document processing pipeline states
 * - Entity extraction and classification
 * - AI-generated insights and confidence scoring
 * - Cross-document analysis results
 */

// ============================================================================
// DOCUMENT PROCESSING PIPELINE TYPES
// ============================================================================

/**
 * Processing states for the document pipeline
 * This represents a deterministic state machine, not random transitions
 */
export type ProcessingState = 
  | 'queued'      // Document accepted, waiting for processing slot
  | 'parsing'     // Extracting text content and structure
  | 'analyzing'   // AI entity extraction and insight generation
  | 'completed'   // Successfully processed
  | 'failed';     // Processing error occurred

/**
 * Error types for failed document processing
 * Each error has specific recovery strategies
 */
export type ProcessingError = 
  | 'unsupported_format'  // File type not supported
  | 'corrupted_file'      // Unable to parse file content
  | 'oversized'           // Exceeds maximum file size
  | 'parsing_failed'      // Text extraction error
  | 'analysis_timeout';   // AI processing exceeded time limit

/**
 * Represents an uploaded document in the system
 */
export interface Document {
  id: string;
  name: string;
  type: string;                    // MIME type or file extension
  size: number;                    // Size in bytes
  uploadedAt: Date;
  state: ProcessingState;
  error?: ProcessingError;
  
  // Raw content (available after parsing)
  content?: string;
  
  // AI-generated analysis (available after analyzing)
  summary?: DocumentSummary;
  entities?: ExtractedEntity[];
  
  // Processing metadata
  processingStartedAt?: Date;
  processingCompletedAt?: Date;
  processingDuration?: number;     // Milliseconds
}

// ============================================================================
// AI ANALYSIS & INSIGHT TYPES
// ============================================================================

/**
 * AI-generated executive summary with confidence scoring
 * Confidence represents the AI's certainty in its analysis (0-100%)
 */
export interface DocumentSummary {
  executiveSummary: string;        // High-level overview (2-3 sentences)
  keyFindings: KeyFinding[];       // Bullet-point insights
  overallConfidence: number;       // 0-100: AI certainty in analysis
  generatedAt: Date;
  
  // Metadata about the analysis
  wordCount: number;
  complexity: 'low' | 'medium' | 'high';
  primaryTopic: string;
}

/**
 * Individual key finding extracted by AI
 * Each finding has independent confidence scoring
 */
export interface KeyFinding {
  id: string;
  text: string;
  confidence: number;              // 0-100: certainty for this specific finding
  category: FindingCategory;
  relatedEntities: string[];       // Entity IDs referenced in this finding
}

/**
 * Categories for classifying key findings
 * Used for filtering and visualization in the insight dashboard
 */
export type FindingCategory = 
  | 'financial'
  | 'risk'
  | 'opportunity'
  | 'compliance'
  | 'strategic'
  | 'operational';

// ============================================================================
// ENTITY EXTRACTION TYPES
// ============================================================================

/**
 * Entity types recognized by the NLP pipeline
 * Each type has a semantic color for consistent highlighting
 */
export type EntityType = 
  | 'person'        // Individual names
  | 'organization'  // Companies, institutions
  | 'date'          // Temporal references
  | 'money'         // Financial amounts
  | 'location'      // Geographic references
  | 'metric'        // KPIs and measurements
  | 'technology';   // Products, platforms, tech terms

/**
 * Color mapping for entity visualization
 * Consistent across all UI components
 */
export const ENTITY_COLORS: Record<EntityType, string> = {
  person: '#3b82f6',       // Blue
  organization: '#8b5cf6', // Purple
  date: '#10b981',         // Green
  money: '#f59e0b',        // Amber
  location: '#ec4899',     // Pink
  metric: '#06b6d4',       // Cyan
  technology: '#6366f1',   // Indigo
};

/**
 * Extracted entity with position information for inline highlighting
 */
export interface ExtractedEntity {
  id: string;
  text: string;                    // The actual entity text
  type: EntityType;
  confidence: number;              // 0-100: extraction confidence
  
  // Position in source document (for highlighting)
  occurrences: EntityOccurrence[];
  
  // Semantic context
  context?: string;                // Surrounding text snippet
  normalizedValue?: string;        // Standardized form (e.g., "$1M" → "1000000")
}

/**
 * A single occurrence of an entity within document content
 */
export interface EntityOccurrence {
  startIndex: number;
  endIndex: number;
  documentId: string;
  confidence: number;
}

// ============================================================================
// CROSS-DOCUMENT SEARCH & ANALYSIS TYPES
// ============================================================================

/**
 * Search query with semantic and filter options
 */
export interface SearchQuery {
  keyword: string;
  semanticEnabled: boolean;        // Use concept similarity vs exact match
  filters: SearchFilters;
}

/**
 * Multi-dimensional filters for search
 */
export interface SearchFilters {
  entityTypes?: EntityType[];      // Show only docs with these entity types
  states?: ProcessingState[];      // Filter by processing status
  confidenceRange?: [number, number]; // Min/max confidence (0-100)
  dateRange?: [Date, Date];        // Upload date range
}

/**
 * A single search result with relevance explanation
 */
export interface SearchResult {
  documentId: string;
  relevanceScore: number;          // 0-100: how well it matches query
  matchedEntities: string[];       // Entity IDs that matched
  matchedConcepts: string[];       // Semantic concepts that matched
  explanation: string;             // Why this document is relevant
  snippet: string;                 // Relevant excerpt with highlighting
}

// ============================================================================
// INSIGHT DASHBOARD & ANALYTICS TYPES
// ============================================================================

/**
 * Cross-document pattern detection results
 * Generated by analyzing all processed documents together
 */
export interface CrossDocumentInsights {
  topEntities: EntityFrequency[];
  topicClusters: TopicCluster[];
  timelineTrends: TimelineTrend[];
  anomalies: DetectedAnomaly[];
  generatedAt: Date;
}

/**
 * Entity frequency across all documents
 */
export interface EntityFrequency {
  entity: ExtractedEntity;
  frequency: number;               // Number of occurrences
  documentCount: number;           // Number of documents containing it
  trendDirection: 'increasing' | 'stable' | 'decreasing';
}

/**
 * Topic cluster from unsupervised learning (mocked)
 */
export interface TopicCluster {
  id: string;
  name: string;                    // Auto-generated or manually labeled
  keywords: string[];              // Representative terms
  documentIds: string[];           // Documents in this cluster
  coherenceScore: number;          // 0-100: cluster quality metric
}

/**
 * Temporal trend detected in document set
 */
export interface TimelineTrend {
  entityId: string;
  timeline: TimelinePoint[];
  trendType: 'spike' | 'decline' | 'periodic' | 'stable';
  significance: number;            // 0-100: statistical significance
}

export interface TimelinePoint {
  date: Date;
  frequency: number;
  documentIds: string[];
}

/**
 * Detected anomaly or contradiction across documents
 */
export interface DetectedAnomaly {
  id: string;
  type: 'contradiction' | 'outlier' | 'gap' | 'inconsistency';
  description: string;
  affectedDocuments: string[];
  severity: 'low' | 'medium' | 'high';
  confidence: number;              // 0-100: detection confidence
}

// ============================================================================
// UI STATE MANAGEMENT TYPES
// ============================================================================

/**
 * Active view/panel in the UI
 */
export type ActiveView = 
  | 'upload'
  | 'document-viewer'
  | 'search'
  | 'dashboard'
  | 'insights';

/**
 * Global application state
 */
export interface AppState {
  documents: Document[];
  selectedDocumentId: string | null;
  selectedEntityId: string | null;
  activeView: ActiveView;
  searchQuery: SearchQuery | null;
  searchResults: SearchResult[];
  crossDocumentInsights: CrossDocumentInsights | null;
  
  // UI state
  isProcessing: boolean;
  uploadProgress: UploadProgress[];
}

/**
 * Upload progress tracking for user feedback
 */
export interface UploadProgress {
  fileId: string;
  fileName: string;
  progress: number;                // 0-100: percentage
  state: 'uploading' | 'processing' | 'complete' | 'error';
  error?: string;
}
