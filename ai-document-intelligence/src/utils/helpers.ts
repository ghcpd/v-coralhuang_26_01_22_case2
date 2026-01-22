/**
 * ============================================================================
 * Utility Functions
 * ============================================================================
 */

/**
 * Generates a unique identifier.
 * Uses timestamp + random for simplicity. In production, use UUID.
 */
export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Formats file size for display.
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  
  const size = bytes / Math.pow(1024, exponent);
  return `${size.toFixed(exponent > 0 ? 1 : 0)} ${units[exponent]}`;
}

/**
 * Formats a date for display.
 */
export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Formats duration in milliseconds for display.
 */
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

/**
 * Truncates text with ellipsis.
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

/**
 * Debounce function for search inputs.
 */
export function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Clamps a number between min and max.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Gets the confidence level category.
 * 
 * Confidence Display Strategy:
 * - HIGH (80-100%): Strong extraction, display with confidence
 * - MEDIUM (60-79%): Reasonable extraction, subtle indicator
 * - LOW (40-59%): Uncertain, warning indicator
 * - VERY_LOW (<40%): Unreliable, explicit warning with review suggestion
 */
export type ConfidenceLevel = 'high' | 'medium' | 'low' | 'very_low';

export function getConfidenceLevel(confidence: number): ConfidenceLevel {
  if (confidence >= 80) return 'high';
  if (confidence >= 60) return 'medium';
  if (confidence >= 40) return 'low';
  return 'very_low';
}

/**
 * Gets CSS class for confidence level.
 */
export function getConfidenceClass(confidence: number): string {
  const level = getConfidenceLevel(confidence);
  return `confidence-${level}`;
}

/**
 * Entity color system.
 * 
 * Color Selection Rationale:
 * - PERSON (Blue): Trust, professionalism, corporate identity
 * - ORGANIZATION (Purple): Authority, structure, formality
 * - DATE (Green): Time progression, growth, positive association
 * - METRIC (Orange): Attention, measurement, importance
 * - LOCATION (Teal): Geography, context, neutrality
 * - CONCEPT (Indigo): Abstract thinking, ideas, innovation
 */
export const ENTITY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  person: { bg: '#DBEAFE', text: '#1E40AF', border: '#3B82F6' },
  organization: { bg: '#EDE9FE', text: '#5B21B6', border: '#8B5CF6' },
  date: { bg: '#D1FAE5', text: '#065F46', border: '#10B981' },
  metric: { bg: '#FEF3C7', text: '#92400E', border: '#F59E0B' },
  location: { bg: '#CCFBF1', text: '#115E59', border: '#14B8A6' },
  concept: { bg: '#E0E7FF', text: '#3730A3', border: '#6366F1' },
};

/**
 * Gets entity color configuration.
 */
export function getEntityColor(entityType: string): { bg: string; text: string; border: string } {
  return ENTITY_COLORS[entityType] || { bg: '#F3F4F6', text: '#374151', border: '#9CA3AF' };
}

/**
 * Extracts file extension from filename.
 */
export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop()!.toLowerCase() : '';
}

/**
 * Checks if a processing state is terminal (completed or failed).
 */
export function isTerminalState(status: string): boolean {
  return status === 'completed' || status === 'failed';
}

/**
 * Gets human-readable processing status.
 */
export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    queued: 'Queued',
    parsing: 'Parsing Document',
    analyzing: 'AI Analysis',
    completed: 'Completed',
    failed: 'Failed',
  };
  return labels[status] || status;
}
