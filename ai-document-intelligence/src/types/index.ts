/**
 * ============================================================================
 * AI Document Intelligence Platform - Type Definitions
 * ============================================================================
 * 
 * This file defines the complete type system for the document intelligence
 * platform. Types are organized by domain concern:
 * 
 * 1. Document Types - Core document model and metadata
 * 2. Processing Types - Pipeline states and processing results
 * 3. Entity Types - NLP entity extraction model
 * 4. Analysis Types - AI-generated insights and summaries
 * 5. Search Types - Cross-document search and filtering
 * 6. Dashboard Types - Analytics and pattern detection
 * 
 * Design Philosophy:
 * - All states are explicitly modeled (no implicit nulls)
 * - Processing pipeline uses discriminated unions for type safety
 * - Entity types are extensible for future NLP integrations
 * - Confidence scores are first-class citizens throughout the system
 */

// ============================================================================
// Document Core Types
// ============================================================================

/**
 * Supported document formats for upload and processing.
 * Each format has specific parsing strategies in the mock AI layer.
 */
export type DocumentFormat = 'pdf' | 'docx' | 'txt';

/**
 * File validation result - used during upload to provide immediate feedback
 */
export interface FileValidation {
  isValid: boolean;
  error?: FileValidationError;
}

export type FileValidationError = 
  | { type: 'unsupported_format'; format: string; supportedFormats: DocumentFormat[] }
  | { type: 'file_too_large'; size: number; maxSize: number }
  | { type: 'empty_file' }
  | { type: 'corrupted'; reason: string };

/**
 * Core document model representing an uploaded file through its lifecycle.
 * 
 * Key design decisions:
 * - `id` is generated client-side for immediate UI binding
 * - `content` stores extracted text after parsing phase
 * - `processingState` uses discriminated union for type-safe state handling
 */
export interface Document {
  id: string;
  fileName: string;
  fileType: DocumentFormat;
  fileSize: number; // bytes
  uploadTimestamp: Date;
  lastModified: Date;
  content: string | null; // null until parsing complete
  processingState: ProcessingState;
  analysis: DocumentAnalysis | null; // null until analysis complete
}

// ============================================================================
// Processing Pipeline Types
// ============================================================================

/**
 * Document processing pipeline states.
 * 
 * State Machine:
 * 
 *   [upload] → QUEUED → PARSING → ANALYZING → COMPLETED
 *                ↓          ↓           ↓
 *              FAILED     FAILED      FAILED
 * 
 * Each state carries relevant metadata for UI feedback:
 * - QUEUED: position in queue, estimated start time
 * - PARSING: extraction progress
 * - ANALYZING: AI processing progress, current phase
 * - COMPLETED: total processing time
 * - FAILED: error details, recovery options
 */
export type ProcessingState = 
  | ProcessingQueued
  | ProcessingParsing
  | ProcessingAnalyzing
  | ProcessingCompleted
  | ProcessingFailed;

export interface ProcessingQueued {
  status: 'queued';
  queuePosition: number;
  enqueuedAt: Date;
  estimatedStartTime: Date;
}

export interface ProcessingParsing {
  status: 'parsing';
  startedAt: Date;
  progress: number; // 0-100
  currentPhase: 'text_extraction' | 'structure_analysis' | 'content_normalization';
}

export interface ProcessingAnalyzing {
  status: 'analyzing';
  startedAt: Date;
  progress: number; // 0-100
  currentPhase: AnalysisPhase;
}

export type AnalysisPhase = 
  | 'entity_recognition'
  | 'summary_generation'
  | 'key_findings_extraction'
  | 'confidence_calibration'
  | 'cross_reference_linking';

export interface ProcessingCompleted {
  status: 'completed';
  startedAt: Date;
  completedAt: Date;
  processingDurationMs: number;
}

export interface ProcessingFailed {
  status: 'failed';
  startedAt: Date;
  failedAt: Date;
  error: ProcessingError;
  retryable: boolean;
  retryCount: number;
}

export interface ProcessingError {
  code: string;
  message: string;
  phase: 'parsing' | 'analyzing';
  details?: string;
}

// ============================================================================
// Entity Extraction Types
// ============================================================================

/**
 * Entity types recognized by the NLP system.
 * 
 * Color coding strategy (defined in styles):
 * - PERSON: Blue (#3B82F6) - Trust, professionalism
 * - ORGANIZATION: Purple (#8B5CF6) - Authority, structure
 * - DATE: Green (#10B981) - Time, growth, progress
 * - METRIC: Orange (#F59E0B) - Attention, measurement
 * - LOCATION: Teal (#14B8A6) - Geography, context
 * - CONCEPT: Indigo (#6366F1) - Abstract ideas
 */
export type EntityType = 
  | 'person'
  | 'organization'
  | 'date'
  | 'metric'
  | 'location'
  | 'concept';

/**
 * Extracted entity with position information for inline highlighting.
 * 
 * Key design decisions:
 * - `positions` array supports multiple occurrences in document
 * - `confidence` allows UI to show uncertain extractions differently
 * - `normalizedValue` enables semantic matching (e.g., "Jan 2024" → "2024-01-01")
 */
export interface ExtractedEntity {
  id: string;
  type: EntityType;
  value: string; // Original text as it appears in document
  normalizedValue: string; // Standardized form for comparison
  confidence: number; // 0-100
  positions: EntityPosition[];
  metadata: EntityMetadata;
}

export interface EntityPosition {
  startIndex: number;
  endIndex: number;
  sentenceContext: string; // Surrounding sentence for preview
}

export interface EntityMetadata {
  frequency: number; // How many times entity appears
  firstOccurrence: number; // Index of first occurrence
  relatedEntities: string[]; // IDs of entities that co-occur nearby
}

// ============================================================================
// Document Analysis Types
// ============================================================================

/**
 * Complete AI analysis result for a document.
 * 
 * Analysis confidence strategy:
 * - Overall confidence: weighted average of component confidences
 * - Summary confidence: based on text coherence and coverage
 * - Finding confidence: individual confidence per finding
 * - Entity confidence: extraction reliability per entity
 * 
 * Confidence thresholds for UI:
 * - 80-100%: High confidence (solid display)
 * - 60-79%: Medium confidence (subtle indicator)
 * - 40-59%: Low confidence (warning indicator)
 * - <40%: Uncertain (explicit warning, manual review suggested)
 */
export interface DocumentAnalysis {
  documentId: string;
  analyzedAt: Date;
  
  // Executive summary with confidence
  summary: AnalysisSummary;
  
  // Extracted key findings
  keyFindings: KeyFinding[];
  
  // All extracted entities
  entities: ExtractedEntity[];
  
  // Topic classification
  topics: TopicClassification[];
  
  // Cross-document references found
  crossReferences: CrossReference[];
  
  // Overall analysis metrics
  metrics: AnalysisMetrics;
}

export interface AnalysisSummary {
  text: string;
  confidence: number; // 0-100
  uncertainAreas: UncertainArea[];
  wordCount: number;
  coverageScore: number; // How much of document is represented
}

export interface UncertainArea {
  topic: string;
  reason: string;
  suggestedReview: boolean;
}

export interface KeyFinding {
  id: string;
  finding: string;
  confidence: number;
  importance: 'critical' | 'high' | 'medium' | 'low';
  supportingEvidence: string[];
  relatedEntityIds: string[];
}

export interface TopicClassification {
  topic: string;
  confidence: number;
  keywords: string[];
}

export interface CrossReference {
  targetDocumentId: string;
  referenceType: 'citation' | 'related_topic' | 'shared_entity' | 'temporal_sequence';
  strength: number; // 0-100
  matchedConcepts: string[];
}

export interface AnalysisMetrics {
  overallConfidence: number;
  entityDensity: number; // Entities per 100 words
  topicCoherence: number;
  readabilityScore: number;
  processingTimeMs: number;
}

// ============================================================================
// Search and Filter Types
// ============================================================================

/**
 * Search query model supporting both keyword and semantic search.
 * 
 * Search strategy:
 * - Keyword search: exact and fuzzy text matching
 * - Semantic search: mock embedding similarity (in real system, vector DB)
 * - Filters: applied as post-processing on search results
 */
export interface SearchQuery {
  text: string;
  searchMode: 'keyword' | 'semantic' | 'hybrid';
  filters: SearchFilters;
}

export interface SearchFilters {
  entityTypes: EntityType[];
  documentStatus: ProcessingStatusFilter[];
  confidenceRange: { min: number; max: number };
  dateRange: { start: Date | null; end: Date | null };
  fileTypes: DocumentFormat[];
}

export type ProcessingStatusFilter = 'completed' | 'processing' | 'failed';

export interface SearchResult {
  documentId: string;
  documentName: string;
  relevanceScore: number; // 0-100
  matchType: 'keyword' | 'semantic' | 'entity';
  matches: SearchMatch[];
  explanation: string; // Human-readable relevance explanation
}

export interface SearchMatch {
  type: 'text' | 'entity' | 'topic' | 'concept';
  value: string;
  context: string; // Surrounding text
  position: { start: number; end: number };
  highlightRanges: { start: number; end: number }[];
}

// ============================================================================
// Dashboard and Analytics Types
// ============================================================================

/**
 * Cross-document intelligence dashboard data.
 * 
 * Dashboard design philosophy:
 * - Aggregate insights across all documents
 * - Highlight patterns that aren't visible in single documents
 * - Surface anomalies and contradictions
 * - Provide temporal analysis of document corpus
 */
export interface DashboardData {
  entityFrequency: EntityFrequencyData[];
  topicClusters: TopicCluster[];
  timelineTrends: TimelineTrend[];
  anomalies: DetectedAnomaly[];
  corpusMetrics: CorpusMetrics;
}

export interface EntityFrequencyData {
  entity: string;
  entityType: EntityType;
  frequency: number;
  documentCount: number;
  trend: 'increasing' | 'stable' | 'decreasing';
  recentMentions: { documentId: string; context: string }[];
}

export interface TopicCluster {
  clusterId: string;
  name: string;
  keywords: string[];
  documentIds: string[];
  coherenceScore: number;
  centralConcepts: string[];
}

export interface TimelineTrend {
  date: Date;
  documentCount: number;
  entityMentions: { [entityType: string]: number };
  dominantTopics: string[];
  sentimentScore: number; // -1 to 1
}

export interface DetectedAnomaly {
  id: string;
  type: 'contradiction' | 'outlier' | 'sudden_change' | 'missing_data';
  severity: 'high' | 'medium' | 'low';
  description: string;
  affectedDocuments: string[];
  suggestedAction: string;
}

export interface CorpusMetrics {
  totalDocuments: number;
  totalEntities: number;
  averageConfidence: number;
  processingSuccessRate: number;
  topEntityTypes: { type: EntityType; count: number }[];
  dateRange: { earliest: Date; latest: Date } | null;
}

// ============================================================================
// Application State Types
// ============================================================================

/**
 * Global application state structure.
 * 
 * State management strategy:
 * - Documents are the primary data source
 * - Derived data (dashboard, search results) computed from documents
 * - UI state (selections, panel visibility) kept separate
 */
export interface AppState {
  documents: Document[];
  selectedDocumentId: string | null;
  searchQuery: SearchQuery | null;
  searchResults: SearchResult[];
  dashboardData: DashboardData | null;
  processingQueue: string[]; // Document IDs in processing order
  uiState: UIState;
}

export interface UIState {
  activePanel: 'upload' | 'document' | 'search' | 'dashboard';
  entityPanelVisible: boolean;
  selectedEntityId: string | null;
  uploadDropzoneActive: boolean;
  processingLogVisible: boolean;
}

// ============================================================================
// Event Types for State Updates
// ============================================================================

export type AppAction =
  | { type: 'ADD_DOCUMENT'; document: Document }
  | { type: 'UPDATE_DOCUMENT'; documentId: string; updates: Partial<Document> }
  | { type: 'REMOVE_DOCUMENT'; documentId: string }
  | { type: 'SET_PROCESSING_STATE'; documentId: string; state: ProcessingState }
  | { type: 'SET_ANALYSIS'; documentId: string; analysis: DocumentAnalysis }
  | { type: 'SELECT_DOCUMENT'; documentId: string | null }
  | { type: 'SET_SEARCH_QUERY'; query: SearchQuery | null }
  | { type: 'SET_SEARCH_RESULTS'; results: SearchResult[] }
  | { type: 'UPDATE_DASHBOARD'; data: DashboardData }
  | { type: 'UPDATE_UI_STATE'; updates: Partial<UIState> }
  | { type: 'RETRY_PROCESSING'; documentId: string };
