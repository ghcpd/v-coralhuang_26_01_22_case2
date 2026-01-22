export type DocumentStatus = 'queued' | 'parsing' | 'analyzing' | 'completed' | 'failed';
export type EntityType = 'person' | 'org' | 'date' | 'metric';

export interface ExtractedEntity {
  id: string;
  type: EntityType;
  value: string;
  occurrences: number[]; // character offsets for inline highlight anchor
}

export interface DocumentRecord {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: number;
  status: DocumentStatus;
  failureReason?: string;
  rawText: string;
  summary?: string;
  keyFindings?: string[];
  confidence?: number;
  relevanceReason?: string;
  entities: ExtractedEntity[];
  semanticTopics?: string[];
  timelineDate?: string;
  anomalies?: string[];
}

export interface SearchFilters {
  keyword: string;
  semanticConcept: string;
  entityType: EntityType | 'any';
  status: DocumentStatus | 'any';
  minConfidence: number;
  maxConfidence: number;
}
