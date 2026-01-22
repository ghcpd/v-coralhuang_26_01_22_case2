/**
 * Document Viewer Component
 * Displays document content with entity highlighting and AI summary
 */

import { Document, ExtractedEntity, ENTITY_COLORS } from '../types';
import { FileText, Calendar, TrendingUp, AlertTriangle, Check } from 'lucide-react';
import './DocumentViewer.css';

interface DocumentViewerProps {
  document: Document;
  selectedEntityId: string | null;
  onEntitySelect: (entityId: string) => void;
}

export default function DocumentViewer({
  document,
  selectedEntityId,
  onEntitySelect,
}: DocumentViewerProps) {
  /**
   * Render document content with entity highlighting
   */
  const renderHighlightedContent = () => {
    if (!document.content || !document.entities) {
      return <div className="document-raw-content">{document.content || 'Loading content...'}</div>;
    }

    const content = document.content;
    const entities = document.entities;

    // Sort entities by position (earliest first)
    const sortedOccurrences = entities
      .flatMap(entity =>
        entity.occurrences.map(occ => ({
          ...occ,
          entity,
        }))
      )
      .sort((a, b) => a.startIndex - b.startIndex);

    const segments: React.ReactNode[] = [];
    let lastIndex = 0;

    for (const occurrence of sortedOccurrences) {
      const { startIndex, endIndex, entity } = occurrence;

      // Add text before entity
      if (startIndex > lastIndex) {
        segments.push(
          <span key={`text-${lastIndex}`}>{content.substring(lastIndex, startIndex)}</span>
        );
      }

      // Add highlighted entity
      const isSelected = entity.id === selectedEntityId;
      segments.push(
        <span
          key={`entity-${entity.id}-${startIndex}`}
          className={`entity-highlight ${entity.type} ${isSelected ? 'selected' : ''}`}
          onClick={() => onEntitySelect(entity.id)}
          title={`${entity.type}: ${entity.text} (${entity.confidence}% confidence)`}
        >
          {content.substring(startIndex, endIndex)}
        </span>
      );

      lastIndex = endIndex;
    }

    // Add remaining text
    if (lastIndex < content.length) {
      segments.push(<span key={`text-${lastIndex}`}>{content.substring(lastIndex)}</span>);
    }

    return <div className="document-highlighted-content">{segments}</div>;
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'financial':
        return <TrendingUp size={14} />;
      case 'risk':
        return <AlertTriangle size={14} />;
      case 'opportunity':
        return <TrendingUp size={14} />;
      default:
        return <FileText size={14} />;
    }
  };

  const getStateColor = () => {
    switch (document.state) {
      case 'completed':
        return 'var(--color-success)';
      case 'failed':
        return 'var(--color-error)';
      case 'analyzing':
        return 'var(--color-state-analyzing)';
      case 'parsing':
        return 'var(--color-state-parsing)';
      default:
        return 'var(--color-text-tertiary)';
    }
  };

  return (
    <div className="document-viewer">
      {/* Document Header */}
      <div className="document-viewer-header">
        <div className="document-viewer-title">
          <FileText size={24} />
          <h2>{document.name}</h2>
        </div>

        <div className="document-viewer-meta">
          <div className="meta-item">
            <Calendar size={14} />
            <span>{document.uploadedAt.toLocaleString()}</span>
          </div>
          <div className="meta-item">
            <span>{(document.size / 1024).toFixed(1)} KB</span>
          </div>
          <div className="meta-item">
            <span
              className="badge"
              style={{ background: getStateColor() }}
            >
              {document.state}
            </span>
          </div>
          {document.processingDuration && (
            <div className="meta-item text-tertiary">
              <span>Processed in {(document.processingDuration / 1000).toFixed(1)}s</span>
            </div>
          )}
        </div>
      </div>

      {/* AI Summary Section */}
      {document.summary && (
        <div className="document-summary-section">
          <div className="summary-header">
            <h3>AI-Generated Summary</h3>
            <div className="confidence-indicator">
              <Check size={14} />
              <span>{document.summary.overallConfidence}% Confidence</span>
            </div>
          </div>

          <div className="summary-executive">
            <h4>Executive Summary</h4>
            <p>{document.summary.executiveSummary}</p>
          </div>

          <div className="summary-metadata">
            <span className="summary-meta-item">
              <strong>Topic:</strong> {document.summary.primaryTopic}
            </span>
            <span className="summary-meta-item">
              <strong>Complexity:</strong> {document.summary.complexity}
            </span>
            <span className="summary-meta-item">
              <strong>Word Count:</strong> {document.summary.wordCount.toLocaleString()}
            </span>
          </div>

          {document.summary.keyFindings.length > 0 && (
            <div className="key-findings">
              <h4>Key Findings</h4>
              <ul>
                {document.summary.keyFindings.map((finding) => (
                  <li key={finding.id} className="finding-item">
                    <div className="finding-header">
                      {getCategoryIcon(finding.category)}
                      <span className="finding-category">{finding.category}</span>
                      <span className="finding-confidence text-tertiary">
                        {Math.round(finding.confidence)}%
                      </span>
                    </div>
                    <p>{finding.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Error State */}
      {document.state === 'failed' && document.error && (
        <div className="document-error-state">
          <AlertTriangle size={48} />
          <h3>Processing Failed</h3>
          <p>Error: {document.error.replace(/_/g, ' ')}</p>
          <div className="error-details">
            {document.error === 'unsupported_format' && (
              <p>This file type is not supported. Please upload PDF, DOCX, or TXT files.</p>
            )}
            {document.error === 'oversized' && (
              <p>File exceeds the maximum size limit of 5MB.</p>
            )}
            {document.error === 'corrupted_file' && (
              <p>The file appears to be corrupted or malformed. Please upload a valid file.</p>
            )}
          </div>
        </div>
      )}

      {/* Processing State */}
      {(document.state === 'queued' || document.state === 'parsing' || document.state === 'analyzing') && (
        <div className="document-processing-state">
          <div className="spinner" style={{ width: '48px', height: '48px', borderWidth: '4px' }} />
          <h3>Processing Document</h3>
          <p>State: {document.state}</p>
          <div className="progress-bar" style={{ width: '300px', height: '8px' }}>
            <div
              className="progress-bar-fill"
              style={{
                width:
                  document.state === 'queued' ? '25%' :
                  document.state === 'parsing' ? '50%' : '75%',
              }}
            />
          </div>
        </div>
      )}

      {/* Document Content */}
      {document.state === 'completed' && document.content && (
        <div className="document-content-section">
          <h3>Document Content</h3>
          <div className="entity-legend">
            {Object.entries(ENTITY_COLORS).map(([type, color]) => (
              <div key={type} className="entity-legend-item">
                <div
                  className="entity-legend-color"
                  style={{ background: color }}
                />
                <span>{type}</span>
              </div>
            ))}
          </div>
          {renderHighlightedContent()}
        </div>
      )}
    </div>
  );
}
