/**
 * Document Upload Component
 * Handles file upload via drag-and-drop or file picker
 * Displays demo files available in /mock-documents/
 */

import { useRef, useState } from 'react';
import { Document } from '../types';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import './DocumentUpload.css';

interface DocumentUploadProps {
  onFileUpload: (files: FileList | File[]) => void;
  documents: Document[];
}

// Mock documents available for demo
const MOCK_DOCUMENTS = [
  { name: 'quarterly-business-review-q4-2025.txt', size: 3421, type: 'Business Report' },
  { name: 'ai-ethics-research-paper.txt', size: 8934, type: 'Research Paper' },
  { name: 'security-incident-report-oct-2025.txt', size: 6234, type: 'Security Report' },
  { name: 'merger-acquisition-agreement.txt', size: 12456, type: 'Legal Contract' },
  { name: 'corrupted-file-example.txt', size: 234, type: 'Corrupted (Demo)' },
];

export default function DocumentUpload({ onFileUpload, documents }: DocumentUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files.length > 0) {
      onFileUpload(e.dataTransfer.files);
    }
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileUpload(e.target.files);
    }
  };

  const handleMockFileUpload = async (fileName: string) => {
    try {
      const response = await fetch(`/mock-documents/${fileName}`);
      const blob = await response.blob();
      const file = new File([blob], fileName, { type: 'text/plain' });
      onFileUpload([file]);
    } catch (error) {
      console.error('Failed to load mock file:', error);
    }
  };

  const processingDocs = documents.filter(d => 
    d.state === 'queued' || d.state === 'parsing' || d.state === 'analyzing'
  );

  return (
    <div className="document-upload">
      <div className="upload-section">
        <h2>Upload Documents for AI Analysis</h2>
        <p className="text-secondary">
          Upload reports, contracts, research papers, or logs to extract insights, 
          entities, and cross-document patterns using AI.
        </p>

        <div
          className={`dropzone ${isDragging ? 'dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleFileSelect}
        >
          <Upload size={48} className="dropzone-icon" />
          <h3>Drag & Drop Files Here</h3>
          <p className="text-secondary">or click to browse</p>
          <p className="text-tertiary" style={{ fontSize: '12px', marginTop: '8px' }}>
            Supported: PDF, DOCX, TXT • Max 5MB
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".txt,.pdf,.docx,.doc"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </div>

      <div className="demo-files-section">
        <h3>
          <FileText size={20} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
          Demo Files Available
        </h3>
        <p className="text-secondary mb-md">
          Try the platform with these pre-loaded sample documents:
        </p>

        <div className="demo-files-grid">
          {MOCK_DOCUMENTS.map((doc) => (
            <div key={doc.name} className="demo-file-card">
              <div className="demo-file-header">
                <FileText size={24} className="demo-file-icon" />
                <div className="demo-file-info">
                  <div className="demo-file-name">{doc.name}</div>
                  <div className="demo-file-meta text-tertiary">
                    {doc.type} • {(doc.size / 1024).toFixed(1)}KB
                  </div>
                </div>
              </div>
              <button
                className="demo-file-button"
                onClick={() => handleMockFileUpload(doc.name)}
              >
                Upload to Platform
              </button>
            </div>
          ))}
        </div>

        <div className="upload-info-box">
          <AlertCircle size={20} />
          <div>
            <strong>About the Demo</strong>
            <p className="text-secondary">
              The corrupted-file-example.txt demonstrates error handling. 
              All processing is simulated with deterministic state transitions 
              (queued → parsing → analyzing → completed).
            </p>
          </div>
        </div>
      </div>

      {processingDocs.length > 0 && (
        <div className="processing-status-section">
          <h3>Processing Status</h3>
          {processingDocs.map((doc) => (
            <div key={doc.id} className="processing-item">
              <div className="processing-item-header">
                <span>{doc.name}</span>
                <span className={`badge ${doc.state}`}>{doc.state}</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-bar-fill"
                  style={{
                    width: doc.state === 'queued' ? '25%' :
                           doc.state === 'parsing' ? '50%' :
                           doc.state === 'analyzing' ? '75%' : '100%'
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
