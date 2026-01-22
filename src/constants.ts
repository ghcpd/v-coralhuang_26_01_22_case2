import { EntityType } from './types';

// Semantic color system by entity type keeps highlights consistent across panels.
export const ENTITY_COLORS: Record<EntityType, string> = {
  person: '#0ea5e9',
  org: '#0f172a',
  date: '#f59e0b',
  metric: '#16a34a'
};

export const STATUS_STEPS = ['queued', 'parsing', 'analyzing', 'completed'] as const;

export const SUPPORTED_TYPES = ['pdf', 'docx', 'txt'];

// Validation guard: treat anything above this size (or explicitly named "oversized") as exceeding demo limits.
export const MAX_SIZE_BYTES = 60000; // demo-friendly limit so oversized mocks stay lightweight

export const SEMANTIC_SEEDS: Record<string, string[]> = {
  risk: ['liability', 'exposure', 'breach', 'issue'],
  finance: ['revenue', 'profit', 'loss', 'margin', 'kpi'],
  research: ['study', 'experiment', 'finding', 'evidence'],
  contract: ['clause', 'agreement', 'party', 'effective date'],
  operations: ['uptime', 'latency', 'incident', 'ticket']
};
