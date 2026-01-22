/**
 * ============================================================================
 * Document Viewer Panel
 * ============================================================================
 * 
 * Displays the selected document with:
 * - AI-generated summary and key findings
 * - Document content with entity highlighting
 * - Confidence indicators throughout
 * 
 * Layout:
 * - Header with document info and confidence badge
 * - Summary section with expandable findings
 * - Content area with inline entity highlights
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  FileText, 
  AlertTriangle, 
  ChevronDown, 
  ChevronRight,
  Target,
  Brain,
  TrendingUp,
  Clock,
  BarChart2
} from 'lucide-react';
import { useDocumentIntelligence } from '../../context/DocumentIntelligenceContext';
import { formatDate, formatDuration, getConfidenceLevel, getEntityColor, truncateText } from '../../utils/helpers';
import type { ExtractedEntity, KeyFinding } from '../../types';
import './DocumentViewer.css';

export const DocumentViewerPanel: React.FC = () => {
  const { selectedDocument, state, updateUIState } = useDocumentIntelligence();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['summary', 'findings'])
  );
  const contentRef = useRef<HTMLDivElement>(null);

  // Toggle section expansion
  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  // Scroll to entity position in content
  const scrollToEntity = (entityId: string) => {
    updateUIState({ selectedEntityId: entityId });
    const element = document.querySelector(`[data-entity-id="${entityId}"]`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('highlight-pulse');
      setTimeout(() => element.classList.remove('highlight-pulse'), 2000);
    }
  };

  if (!selectedDocument) {
    return (
      <div className="document-viewer empty">
        <div className="empty-state">
          <FileText size={48} className="empty-icon" />
          <h3>No Document Selected</h3>
          <p>Select a document from the upload panel to view its analysis</p>
        </div>
      </div>
    );
  }

  const { processingState, analysis, content, fileName } = selectedDocument;
  const isCompleted = processingState.status === 'completed';

  return (
    <div className="document-viewer">
      {/* Document Header */}
      <div className="viewer-header">
        <div className="header-info">
          <h2 className="document-title">{fileName}</h2>
          <div className="document-meta-row">
            <span>Uploaded {formatDate(selectedDocument.uploadTimestamp)}</span>
            {processingState.status === 'completed' && (
              <>
                <span className="separator">•</span>
                <span>Processed in {formatDuration(processingState.processingDurationMs)}</span>
              </>
            )}
          </div>
        </div>
        
        {analysis && (
          <ConfidenceBadge confidence={analysis.metrics.overallConfidence} />
        )}
      </div>

      {/* Processing Status */}
      {!isCompleted && (
        <ProcessingStatus state={processingState} />
      )}

      {/* Analysis Results */}
      {isCompleted && analysis && (
        <div className="analysis-content">
          {/* Executive Summary */}
          <CollapsibleSection
            id="summary"
            title="Executive Summary"
            icon={<Brain size={16} />}
            isExpanded={expandedSections.has('summary')}
            onToggle={() => toggleSection('summary')}
            badge={<ConfidenceIndicator confidence={analysis.summary.confidence} />}
          >
            <div className="summary-content">
              <p className="summary-text">{analysis.summary.text}</p>
              
              {analysis.summary.uncertainAreas.length > 0 && (
                <div className="uncertain-areas">
                  <div className="uncertain-header">
                    <AlertTriangle size={14} />
                    <span>Areas of Uncertainty</span>
                  </div>
                  {analysis.summary.uncertainAreas.map((area, index) => (
                    <div key={index} className="uncertain-item">
                      <strong>{area.topic}:</strong> {area.reason}
                    </div>
                  ))}
                </div>
              )}

              <div className="summary-stats">
                <div className="stat-item">
                  <Target size={12} />
                  <span>Coverage: {analysis.summary.coverageScore}%</span>
                </div>
                <div className="stat-item">
                  <BarChart2 size={12} />
                  <span>{analysis.summary.wordCount} words</span>
                </div>
              </div>
            </div>
          </CollapsibleSection>

          {/* Key Findings */}
          <CollapsibleSection
            id="findings"
            title="Key Findings"
            icon={<TrendingUp size={16} />}
            isExpanded={expandedSections.has('findings')}
            onToggle={() => toggleSection('findings')}
            badge={<span className="count-badge">{analysis.keyFindings.length}</span>}
          >
            <div className="findings-list">
              {analysis.keyFindings.map((finding) => (
                <FindingCard 
                  key={finding.id} 
                  finding={finding}
                  onEntityClick={scrollToEntity}
                  entities={analysis.entities}
                />
              ))}
              {analysis.keyFindings.length === 0 && (
                <p className="no-findings">No key findings extracted</p>
              )}
            </div>
          </CollapsibleSection>

          {/* Topics */}
          <CollapsibleSection
            id="topics"
            title="Topic Classification"
            icon={<Target size={16} />}
            isExpanded={expandedSections.has('topics')}
            onToggle={() => toggleSection('topics')}
          >
            <div className="topics-grid">
              {analysis.topics.map((topic, index) => (
                <div key={index} className="topic-card">
                  <div className="topic-header">
                    <span className="topic-name">{topic.topic}</span>
                    <ConfidenceIndicator confidence={topic.confidence} size="sm" />
                  </div>
                  <div className="topic-keywords">
                    {topic.keywords.map((kw, i) => (
                      <span key={i} className="keyword-tag">{kw}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleSection>

          {/* Document Content with Highlighting */}
          <CollapsibleSection
            id="content"
            title="Document Content"
            icon={<FileText size={16} />}
            isExpanded={expandedSections.has('content')}
            onToggle={() => toggleSection('content')}
          >
            <div className="document-content" ref={contentRef}>
              <HighlightedContent 
                content={content || ''} 
                entities={analysis.entities}
                selectedEntityId={state.uiState.selectedEntityId}
              />
            </div>
          </CollapsibleSection>
        </div>
      )}
    </div>
  );
};

/**
 * Confidence badge component for overall score.
 */
interface ConfidenceBadgeProps {
  confidence: number;
}

const ConfidenceBadge: React.FC<ConfidenceBadgeProps> = ({ confidence }) => {
  const level = getConfidenceLevel(confidence);
  
  return (
    <div className={`confidence-badge confidence-${level}`}>
      <div className="confidence-circle">
        <svg viewBox="0 0 36 36" className="confidence-svg">
          <path
            className="confidence-bg"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          />
          <path
            className="confidence-fill"
            strokeDasharray={`${confidence}, 100`}
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          />
        </svg>
        <span className="confidence-value">{confidence}%</span>
      </div>
      <span className="confidence-label">Confidence</span>
    </div>
  );
};

/**
 * Small confidence indicator.
 */
interface ConfidenceIndicatorProps {
  confidence: number;
  size?: 'sm' | 'md';
}

const ConfidenceIndicator: React.FC<ConfidenceIndicatorProps> = ({ confidence, size = 'md' }) => {
  const level = getConfidenceLevel(confidence);
  
  return (
    <span className={`confidence-indicator confidence-${level} size-${size}`}>
      {confidence}%
    </span>
  );
};

/**
 * Processing status component.
 */
interface ProcessingStatusProps {
  state: any;
}

const ProcessingStatus: React.FC<ProcessingStatusProps> = ({ state }) => {
  const phaseLabels: Record<string, string> = {
    text_extraction: 'Extracting text from document...',
    structure_analysis: 'Analyzing document structure...',
    content_normalization: 'Normalizing content...',
    entity_recognition: 'Recognizing entities with NLP...',
    summary_generation: 'Generating executive summary...',
    key_findings_extraction: 'Extracting key findings...',
    confidence_calibration: 'Calibrating confidence scores...',
    cross_reference_linking: 'Linking cross-references...',
  };

  if (state.status === 'queued') {
    return (
      <div className="processing-overlay">
        <Clock size={32} className="processing-icon" />
        <p className="processing-title">Queued for Processing</p>
        <p className="processing-desc">Position {state.queuePosition + 1} in queue</p>
      </div>
    );
  }

  if (state.status === 'failed') {
    return (
      <div className="processing-overlay error">
        <AlertTriangle size={32} className="processing-icon" />
        <p className="processing-title">Processing Failed</p>
        <p className="processing-desc">{state.error.message}</p>
      </div>
    );
  }

  return (
    <div className="processing-overlay">
      <div className="processing-spinner" />
      <p className="processing-title">
        {state.status === 'parsing' ? 'Parsing Document' : 'AI Analysis'}
      </p>
      <p className="processing-desc">
        {phaseLabels[state.currentPhase] || state.currentPhase}
      </p>
      <div className="processing-progress-bar">
        <div 
          className="processing-progress-fill"
          style={{ width: `${state.progress}%` }}
        />
      </div>
    </div>
  );
};

/**
 * Collapsible section component.
 */
interface CollapsibleSectionProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  isExpanded: boolean;
  onToggle: () => void;
  badge?: React.ReactNode;
  children: React.ReactNode;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  id,
  title,
  icon,
  isExpanded,
  onToggle,
  badge,
  children,
}) => {
  return (
    <div className={`collapsible-section ${isExpanded ? 'expanded' : ''}`}>
      <button className="section-header" onClick={onToggle}>
        <div className="section-title">
          {icon}
          <span>{title}</span>
        </div>
        <div className="section-right">
          {badge}
          {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </div>
      </button>
      {isExpanded && (
        <div className="section-content">
          {children}
        </div>
      )}
    </div>
  );
};

/**
 * Finding card component.
 */
interface FindingCardProps {
  finding: KeyFinding;
  onEntityClick: (entityId: string) => void;
  entities: ExtractedEntity[];
}

const FindingCard: React.FC<FindingCardProps> = ({ finding, onEntityClick, entities }) => {
  const importanceColors: Record<string, string> = {
    critical: 'var(--error-color)',
    high: 'var(--warning-color)',
    medium: 'var(--accent-color)',
    low: 'var(--text-muted)',
  };

  const relatedEntities = entities.filter(e => finding.relatedEntityIds.includes(e.id));

  return (
    <div className={`finding-card importance-${finding.importance}`}>
      <div className="finding-header">
        <span 
          className="importance-dot"
          style={{ backgroundColor: importanceColors[finding.importance] }}
        />
        <span className="importance-label">{finding.importance}</span>
        <ConfidenceIndicator confidence={finding.confidence} size="sm" />
      </div>
      <p className="finding-text">{finding.finding}</p>
      {relatedEntities.length > 0 && (
        <div className="finding-entities">
          {relatedEntities.slice(0, 3).map(entity => (
            <button
              key={entity.id}
              className="entity-tag"
              style={{
                backgroundColor: getEntityColor(entity.type).bg,
                color: getEntityColor(entity.type).text,
                borderColor: getEntityColor(entity.type).border,
              }}
              onClick={() => onEntityClick(entity.id)}
            >
              {truncateText(entity.value, 20)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Highlighted content component.
 * Renders document text with entity highlighting.
 */
interface HighlightedContentProps {
  content: string;
  entities: ExtractedEntity[];
  selectedEntityId: string | null;
}

const HighlightedContent: React.FC<HighlightedContentProps> = ({ 
  content, 
  entities,
  selectedEntityId 
}) => {
  // Build highlight map for efficient rendering
  const highlightedContent = useMemo(() => {
    if (!content || entities.length === 0) {
      return [{ text: content, entity: null }];
    }

    // Collect all positions
    const positions: Array<{
      start: number;
      end: number;
      entity: ExtractedEntity;
    }> = [];

    entities.forEach(entity => {
      entity.positions.forEach(pos => {
        positions.push({
          start: pos.startIndex,
          end: pos.endIndex,
          entity,
        });
      });
    });

    // Sort by start position
    positions.sort((a, b) => a.start - b.start);

    // Remove overlapping positions (keep first)
    const filtered: typeof positions = [];
    let lastEnd = -1;
    
    positions.forEach(pos => {
      if (pos.start >= lastEnd) {
        filtered.push(pos);
        lastEnd = pos.end;
      }
    });

    // Build segments
    const segments: Array<{ text: string; entity: ExtractedEntity | null }> = [];
    let currentIndex = 0;

    filtered.forEach(pos => {
      // Add text before this entity
      if (pos.start > currentIndex) {
        segments.push({
          text: content.substring(currentIndex, pos.start),
          entity: null,
        });
      }
      
      // Add entity
      segments.push({
        text: content.substring(pos.start, pos.end),
        entity: pos.entity,
      });
      
      currentIndex = pos.end;
    });

    // Add remaining text
    if (currentIndex < content.length) {
      segments.push({
        text: content.substring(currentIndex),
        entity: null,
      });
    }

    return segments;
  }, [content, entities]);

  return (
    <div className="highlighted-text">
      {highlightedContent.map((segment, index) => {
        if (!segment.entity) {
          return <span key={index}>{segment.text}</span>;
        }

        const colors = getEntityColor(segment.entity.type);
        const isSelected = segment.entity.id === selectedEntityId;

        return (
          <mark
            key={index}
            data-entity-id={segment.entity.id}
            data-entity-type={segment.entity.type}
            className={`entity-highlight ${isSelected ? 'selected' : ''}`}
            style={{
              backgroundColor: colors.bg,
              borderBottomColor: colors.border,
            }}
            title={`${segment.entity.type}: ${segment.entity.value} (${segment.entity.confidence}% confidence)`}
          >
            {segment.text}
          </mark>
        );
      })}
    </div>
  );
};

export default DocumentViewerPanel;
