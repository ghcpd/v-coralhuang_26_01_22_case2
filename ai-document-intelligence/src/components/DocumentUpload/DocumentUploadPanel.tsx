/**
 * ============================================================================
 * Document Upload Panel
 * ============================================================================
 * 
 * Main upload interface with drag-and-drop support, file picker,
 * and document list with processing status.
 * 
 * Layout Strategy:
 * - Dropzone at top for primary action
 * - Document list below showing all uploads
 * - Each document shows status, progress, and actions
 * - Mock documents available for quick demo
 */

import React, { useState, useCallback, useRef } from 'react';
import { Upload, File, AlertCircle, CheckCircle, Clock, RefreshCw, Trash2, X, FolderOpen } from 'lucide-react';
import { useDocumentIntelligence } from '../../context/DocumentIntelligenceContext';
import { useDocumentUpload } from '../../hooks/useDocumentUpload';
import { formatFileSize, formatDate, formatDuration, getStatusLabel } from '../../utils/helpers';
import type { Document, ProcessingState } from '../../types';
import './DocumentUpload.css';

// Mock documents available for demo
const MOCK_DOCUMENTS = [
  { name: 'Q4_2025_Financial_Report.txt', description: 'Quarterly financial analysis' },
  { name: 'Strategic_Partnership_Agreement.txt', description: 'Partnership contract' },
  { name: 'AI_Research_Paper.txt', description: 'Technical research document' },
  { name: 'Market_Analysis_2025.txt', description: 'Market trends and analysis' },
  { name: 'corrupted_file.txt', description: 'Demo: Corrupted file handling' },
  { name: 'failed_analysis.txt', description: 'Demo: Failed processing' },
];

export const DocumentUploadPanel: React.FC = () => {
  const { state, selectDocument, removeDocument, retryProcessing, updateUIState } = useDocumentIntelligence();
  const { uploadFiles } = useDocumentUpload();
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /**
   * Handle file drop event.
   */
  const handleDrop = useCallback(async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    
    const files = event.dataTransfer.files;
    if (files.length > 0) {
      const results = await uploadFiles(files);
      const errors = results.filter(r => !r.success).map(r => r.error!);
      setUploadErrors(errors);
    }
  }, [uploadFiles]);

  /**
   * Handle file input change.
   */
  const handleFileInput = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const results = await uploadFiles(files);
      const errors = results.filter(r => !r.success).map(r => r.error!);
      setUploadErrors(errors);
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [uploadFiles]);

  /**
   * Load mock document for demo.
   */
  const loadMockDocument = useCallback(async (mockDoc: typeof MOCK_DOCUMENTS[0]) => {
    try {
      const response = await fetch(`/mock-documents/${mockDoc.name}`);
      const content = await response.text();
      
      // Create a File-like object from the content using Blob
      const blob = new Blob([content], { type: 'text/plain' });
      const file = Object.assign(blob, {
        name: mockDoc.name,
        lastModified: Date.now(),
      }) as File;
      await uploadFiles([file]);
    } catch (error) {
      console.error('Failed to load mock document:', error);
      setUploadErrors([`Failed to load ${mockDoc.name}`]);
    }
  }, [uploadFiles]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const clearErrors = () => setUploadErrors([]);

  return (
    <div className="upload-panel">
      {/* Header */}
      <div className="upload-panel-header">
        <h2>Document Upload</h2>
        <span className="document-count">{state.documents.length} documents</span>
      </div>

      {/* Dropzone */}
      <div
        className={`dropzone ${isDragOver ? 'dropzone-active' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
      >
        <Upload className="dropzone-icon" size={32} />
        <p className="dropzone-text">
          Drag & drop documents here, or <span className="dropzone-link">browse</span>
        </p>
        <p className="dropzone-hint">Supports PDF, DOCX, TXT (max 10MB)</p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt"
          onChange={handleFileInput}
          className="file-input-hidden"
        />
      </div>

      {/* Upload Errors */}
      {uploadErrors.length > 0 && (
        <div className="upload-errors">
          <div className="upload-errors-header">
            <AlertCircle size={16} />
            <span>Upload Errors</span>
            <button onClick={clearErrors} className="close-btn">
              <X size={14} />
            </button>
          </div>
          {uploadErrors.map((error, index) => (
            <p key={index} className="upload-error-item">{error}</p>
          ))}
        </div>
      )}

      {/* Mock Documents Section */}
      <div className="mock-documents-section">
        <div className="section-header">
          <FolderOpen size={16} />
          <span>Sample Documents (Demo)</span>
        </div>
        <div className="mock-documents-grid">
          {MOCK_DOCUMENTS.map((doc) => (
            <button
              key={doc.name}
              className="mock-document-btn"
              onClick={() => loadMockDocument(doc)}
              title={doc.description}
            >
              <File size={14} />
              <span className="mock-doc-name">{doc.name.replace('.txt', '')}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Document List */}
      <div className="document-list">
        <div className="section-header">
          <span>Uploaded Documents</span>
        </div>
        
        {state.documents.length === 0 ? (
          <div className="empty-state">
            <File size={24} className="empty-icon" />
            <p>No documents uploaded yet</p>
            <p className="empty-hint">Upload documents or try the sample files above</p>
          </div>
        ) : (
          <div className="document-items">
            {state.documents.map((doc) => (
              <DocumentListItem
                key={doc.id}
                document={doc}
                isSelected={doc.id === state.selectedDocumentId}
                onSelect={() => {
                  selectDocument(doc.id);
                  updateUIState({ activePanel: 'document' });
                }}
                onRemove={() => removeDocument(doc.id)}
                onRetry={() => retryProcessing(doc.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Individual document list item component.
 */
interface DocumentListItemProps {
  document: Document;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onRetry: () => void;
}

const DocumentListItem: React.FC<DocumentListItemProps> = ({
  document,
  isSelected,
  onSelect,
  onRemove,
  onRetry,
}) => {
  const status = document.processingState.status;
  
  return (
    <div
      className={`document-item ${isSelected ? 'selected' : ''} status-${status}`}
      onClick={onSelect}
    >
      <div className="document-item-main">
        <div className="document-icon">
          {getStatusIcon(document.processingState)}
        </div>
        
        <div className="document-info">
          <p className="document-name" title={document.fileName}>
            {document.fileName}
          </p>
          <div className="document-meta">
            <span className="file-size">{formatFileSize(document.fileSize)}</span>
            <span className="separator">•</span>
            <span className="file-type">{document.fileType.toUpperCase()}</span>
            <span className="separator">•</span>
            <span className="upload-time">{formatDate(document.uploadTimestamp)}</span>
          </div>
        </div>

        <div className="document-actions">
          {status === 'failed' && (
            <button 
              className="action-btn retry-btn" 
              onClick={(e) => { e.stopPropagation(); onRetry(); }}
              title="Retry processing"
            >
              <RefreshCw size={14} />
            </button>
          )}
          <button 
            className="action-btn remove-btn" 
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            title="Remove document"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Processing Progress */}
      {(status === 'parsing' || status === 'analyzing') && (
        <ProcessingProgress state={document.processingState} />
      )}

      {/* Status Messages */}
      {status === 'queued' && (
        <div className="status-message queued">
          <Clock size={12} />
          <span>Queued for processing</span>
        </div>
      )}

      {status === 'failed' && document.processingState.status === 'failed' && (
        <div className="status-message failed">
          <AlertCircle size={12} />
          <span>{document.processingState.error.message}</span>
        </div>
      )}

      {status === 'completed' && document.processingState.status === 'completed' && (
        <div className="status-message completed">
          <CheckCircle size={12} />
          <span>Processed in {formatDuration(document.processingState.processingDurationMs)}</span>
        </div>
      )}
    </div>
  );
};

/**
 * Processing progress bar component.
 */
interface ProcessingProgressProps {
  state: ProcessingState;
}

const ProcessingProgress: React.FC<ProcessingProgressProps> = ({ state }) => {
  if (state.status !== 'parsing' && state.status !== 'analyzing') {
    return null;
  }

  const phaseLabels: Record<string, string> = {
    text_extraction: 'Extracting text',
    structure_analysis: 'Analyzing structure',
    content_normalization: 'Normalizing content',
    entity_recognition: 'Recognizing entities',
    summary_generation: 'Generating summary',
    key_findings_extraction: 'Extracting findings',
    confidence_calibration: 'Calibrating confidence',
    cross_reference_linking: 'Linking references',
  };

  return (
    <div className="processing-progress">
      <div className="progress-header">
        <span className="progress-status">{getStatusLabel(state.status)}</span>
        <span className="progress-phase">{phaseLabels[state.currentPhase] || state.currentPhase}</span>
      </div>
      <div className="progress-bar">
        <div 
          className="progress-fill"
          style={{ width: `${state.progress}%` }}
        />
      </div>
    </div>
  );
};

/**
 * Returns appropriate icon for processing status.
 */
function getStatusIcon(state: ProcessingState): React.ReactNode {
  switch (state.status) {
    case 'queued':
      return <Clock size={18} className="status-icon queued" />;
    case 'parsing':
    case 'analyzing':
      return <RefreshCw size={18} className="status-icon processing spin" />;
    case 'completed':
      return <CheckCircle size={18} className="status-icon completed" />;
    case 'failed':
      return <AlertCircle size={18} className="status-icon failed" />;
  }
}

export default DocumentUploadPanel;
