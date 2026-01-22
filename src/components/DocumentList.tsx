/**
 * Document List Component
 * Sidebar list of all uploaded documents with status indicators
 */

import { Document } from '../types';
import { FileText, Check, AlertCircle, Loader, Trash2 } from 'lucide-react';
import './DocumentList.css';

interface DocumentListProps {
  documents: Document[];
  selectedDocumentId: string | null;
  onDocumentSelect: (documentId: string) => void;
  onDocumentDelete: (documentId: string) => void;
}

export default function DocumentList({
  documents,
  selectedDocumentId,
  onDocumentSelect,
  onDocumentDelete,
}: DocumentListProps) {
  const getStateIcon = (state: Document['state']) => {
    switch (state) {
      case 'completed':
        return <Check size={14} className="state-icon completed" />;
      case 'failed':
        return <AlertCircle size={14} className="state-icon failed" />;
      case 'queued':
      case 'parsing':
      case 'analyzing':
        return <Loader size={14} className="state-icon processing" />;
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (date: Date): string => {
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
    return date.toLocaleDateString();
  };

  if (documents.length === 0) {
    return (
      <div className="document-list-empty">
        <FileText size={48} className="empty-icon" />
        <h3>No Documents</h3>
        <p className="text-secondary">
          Upload documents to begin AI analysis
        </p>
      </div>
    );
  }

  return (
    <div className="document-list">
      <div className="document-list-header">
        <h3>Documents ({documents.length})</h3>
      </div>

      <div className="document-list-items">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className={`document-list-item ${selectedDocumentId === doc.id ? 'selected' : ''}`}
          >
            <div
              className="document-list-item-content"
              onClick={() => onDocumentSelect(doc.id)}
            >
              <div className="document-list-item-header">
                <FileText size={16} className="document-icon" />
                {getStateIcon(doc.state)}
              </div>

              <div className="document-list-item-title">{doc.name}</div>

              <div className="document-list-item-meta">
                <span>{formatFileSize(doc.size)}</span>
                <span>•</span>
                <span>{formatDate(doc.uploadedAt)}</span>
              </div>

              {doc.state !== 'completed' && doc.state !== 'failed' && (
                <div className="document-list-item-progress">
                  <div className="progress-bar">
                    <div
                      className="progress-bar-fill"
                      style={{
                        width:
                          doc.state === 'queued' ? '25%' :
                          doc.state === 'parsing' ? '50%' :
                          '75%',
                      }}
                    />
                  </div>
                  <span className="progress-label text-tertiary">{doc.state}</span>
                </div>
              )}

              {doc.state === 'failed' && doc.error && (
                <div className="document-list-item-error">
                  <AlertCircle size={12} />
                  <span>{doc.error.replace(/_/g, ' ')}</span>
                </div>
              )}

              {doc.state === 'completed' && doc.entities && (
                <div className="document-list-item-stats">
                  <span>{doc.entities.length} entities</span>
                  {doc.summary && (
                    <>
                      <span>•</span>
                      <span>{doc.summary.overallConfidence}% confidence</span>
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              className="document-list-item-delete"
              onClick={(e) => {
                e.stopPropagation();
                onDocumentDelete(doc.id);
              }}
              title="Delete document"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
