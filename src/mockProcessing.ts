import { v4 as uuid } from 'uuid';
import { DocumentRecord, ExtractedEntity, SearchFilters } from './types';
import { ENTITY_COLORS, MAX_SIZE_BYTES, SEMANTIC_SEEDS, SUPPORTED_TYPES } from './constants';

// Mock AI summarization: deterministic heuristics
export function generateMockSummary(text: string, name: string): { summary: string; keyFindings: string[]; confidence: number } {
  const normalized = text.replace(/\s+/g, ' ').trim();
  const sentences = normalized.split('.');
  const base = sentences.slice(0, 3).map(s => s.trim()).filter(Boolean);
  const fallback = base.length > 0 ? base.join('. ') : 'Document reviewed; content is concise.';

  const findings: string[] = [];
  if (/risk|issue|concern/i.test(text)) findings.push('Risk flagged for follow-up.');
  if (/profit|revenue|loss|margin/i.test(text)) findings.push('Financial performance indicators detected.');
  if (/timeline|date|deadline|202|201/i.test(text)) findings.push('Scheduling or deadline present.');
  if (/research|study|experiment/i.test(text)) findings.push('Research evidence summarized.');
  if (findings.length === 0) findings.push('Content indexed for semantic search.');

  const confidence = Math.min(95, 55 + Math.floor(normalized.length % 40));

  return {
    summary: `${name} synthesized: ${fallback}`,
    keyFindings: findings,
    confidence
  };
}

// Simple entity extraction: deterministic regex for demo
export function extractEntities(text: string): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];

  const personMatches = [...text.matchAll(/\b([A-Z][a-z]+\s[A-Z][a-z]+)\b/g)];
  personMatches.slice(0, 6).forEach(match => {
    entities.push({ id: uuid(), type: 'person', value: match[1], occurrences: [match.index ?? 0] });
  });

  const orgMatches = [...text.matchAll(/\b([A-Z][A-Za-z]+\s?(Corp|Inc|LLC|Ltd|Systems|Labs))\b/g)];
  orgMatches.slice(0, 6).forEach(match => {
    entities.push({ id: uuid(), type: 'org', value: match[1], occurrences: [match.index ?? 0] });
  });

  const dateMatches = [...text.matchAll(/\b(20\d{2}-\d{2}-\d{2}|\d{1,2}\s[A-Z][a-z]+\s20\d{2})\b/g)];
  dateMatches.slice(0, 6).forEach(match => {
    entities.push({ id: uuid(), type: 'date', value: match[1], occurrences: [match.index ?? 0] });
  });

  const metricMatches = [...text.matchAll(/\b(\d{1,3}(?:,\d{3})*\.?\d*%?)\b/g)];
  metricMatches.slice(0, 6).forEach(match => {
    entities.push({ id: uuid(), type: 'metric', value: match[1], occurrences: [match.index ?? 0] });
  });

  return entities;
}

// Highlight text by entity occurrence; deterministic ordering keeps UX stable
export function highlightText(
  text: string,
  entities: ExtractedEntity[]
): Array<{ segment: string; className?: string; entityId?: string }> {
  const sorted = [...entities].sort((a, b) => (a.occurrences[0] ?? 0) - (b.occurrences[0] ?? 0));
  const chunks: Array<{ segment: string; className?: string; entityId?: string }> = [];
  let cursor = 0;

  sorted.forEach(entity => {
    const start = entity.occurrences[0] ?? 0;
    if (start > cursor) {
      chunks.push({ segment: text.slice(cursor, start) });
    }
    const end = start + entity.value.length;
    const className = `highlight-${entity.type}`;
    chunks.push({ segment: text.slice(start, end), className, entityId: entity.id });
    cursor = end;
  });

  if (cursor < text.length) {
    chunks.push({ segment: text.slice(cursor) });
  }

  return chunks;
}

export function validateFile(file: File): { ok: boolean; reason?: string } {
  const ext = (file.name.split('.').pop() ?? '').toLowerCase();
  if (!SUPPORTED_TYPES.includes(ext)) return { ok: false, reason: 'Unsupported type' };
  if (file.size > MAX_SIZE_BYTES || /oversized/i.test(file.name)) return { ok: false, reason: 'File too large for demo limit' };
  return { ok: true };
}

// Deterministic failure rule: names containing "corrupt" or "fail" mark failure.
export function willFail(fileName: string): boolean {
  return /corrupt|fail/i.test(fileName);
}

// Semantic search scoring is deterministic and explainable
export function semanticScore(text: string, concept: string): { score: number; reason: string } {
  if (!concept) return { score: 0, reason: 'No semantic concept provided' };
  const seed = SEMANTIC_SEEDS[concept.toLowerCase()];
  if (!seed) return { score: 12, reason: 'Concept uses generic similarity baseline' };
  const matches = seed.filter(term => text.toLowerCase().includes(term)).length;
  const score = Math.min(100, 30 + matches * 15);
  return { score, reason: `Matched ${matches} concept terms for ${concept}` };
}

export function buildDocumentRecord(file: File, text: string): DocumentRecord {
  const ext = (file.name.split('.').pop() ?? '').toLowerCase();
  return {
    id: uuid(),
    name: file.name,
    size: file.size,
    type: ext,
    uploadedAt: Date.now(),
    status: 'queued',
    rawText: text,
    entities: extractEntities(text),
    timelineDate: findFirstDate(text),
    anomalies: detectAnomalies(text)
  };
}

export function findFirstDate(text: string): string | undefined {
  const match = text.match(/\b(20\d{2}-\d{2}-\d{2}|\d{1,2}\s[A-Z][a-z]+\s20\d{2})\b/);
  return match ? match[1] : undefined;
}

// Anomaly detector: extremely simple deterministic heuristics
export function detectAnomalies(text: string): string[] {
  const anomalies: string[] = [];
  if (/profit/i.test(text) && /loss/i.test(text)) anomalies.push('Conflicting financial signals (profit and loss both present).');
  if (/uptime\s?99\.99/i.test(text) && /outage/i.test(text)) anomalies.push('High uptime claimed but outage mentioned.');
  if (/TBD|to be determined/i.test(text)) anomalies.push('Unresolved placeholders detected.');
  return anomalies;
}

export function filterDocuments(docs: DocumentRecord[], filters: SearchFilters): DocumentRecord[] {
  return docs.filter(doc => {
    const matchesKeyword = filters.keyword
      ? doc.rawText.toLowerCase().includes(filters.keyword.toLowerCase()) || doc.name.toLowerCase().includes(filters.keyword.toLowerCase())
      : true;

    const semantic = semanticScore(doc.rawText, filters.semanticConcept).score;
    const semanticPass = filters.semanticConcept ? semantic >= 20 : true;

    const statusOk = filters.status === 'any' ? true : doc.status === filters.status;
    const confidenceValue = doc.confidence ?? 0;
    const confidenceOk = confidenceValue >= filters.minConfidence && confidenceValue <= filters.maxConfidence;

    const entityOk = filters.entityType === 'any' ? true : doc.entities.some(e => e.type === filters.entityType);

    return matchesKeyword && semanticPass && statusOk && confidenceOk && entityOk;
  });
}

export function describeRelevance(doc: DocumentRecord, filters: SearchFilters): string {
  const reasons: string[] = [];
  if (filters.keyword) reasons.push(`keyword "${filters.keyword}" present`);
  if (filters.semanticConcept) {
    const semantic = semanticScore(doc.rawText, filters.semanticConcept);
    reasons.push(`${filters.semanticConcept} similarity ${semantic.score}% (${semantic.reason})`);
  }
  if (filters.entityType !== 'any') reasons.push(`contains entity type ${filters.entityType}`);
  if (filters.status !== 'any') reasons.push(`status is ${doc.status}`);
  reasons.push(`confidence ${doc.confidence ?? 0}% within range`);
  return reasons.join('; ');
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function statusIndex(status: DocumentRecord['status']): number {
  return ['queued', 'parsing', 'analyzing', 'completed', 'failed'].indexOf(status);
}

export function entityLabel(type: ExtractedEntity['type']): string {
  switch (type) {
    case 'person':
      return 'People';
    case 'org':
      return 'Organizations';
    case 'date':
      return 'Dates';
    case 'metric':
      return 'Metrics / KPIs';
    default:
      return 'Entity';
  }
}

export function colorFor(type: ExtractedEntity['type']): string {
  return ENTITY_COLORS[type];
}
