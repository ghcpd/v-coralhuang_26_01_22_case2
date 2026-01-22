/**
 * Header Component
 * Top navigation bar with view switching and status indicators
 */

import { ActiveView } from '../types';
import { FileText, Search, BarChart3, Upload } from 'lucide-react';

interface HeaderProps {
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  documentCount: number;
  processingCount: number;
}

export default function Header({ 
  activeView, 
  onViewChange, 
  documentCount, 
  processingCount 
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="app-title">
        <div className="app-title-icon">
          <FileText size={20} />
        </div>
        <h1>AI Document Intelligence Platform</h1>
      </div>

      <nav className="app-nav">
        <button
          className={`nav-button ${activeView === 'upload' ? 'active' : ''}`}
          onClick={() => onViewChange('upload')}
        >
          <Upload size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
          Upload
        </button>
        <button
          className={`nav-button ${activeView === 'document-viewer' ? 'active' : ''}`}
          onClick={() => onViewChange('document-viewer')}
        >
          <FileText size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
          Documents
        </button>
        <button
          className={`nav-button ${activeView === 'search' ? 'active' : ''}`}
          onClick={() => onViewChange('search')}
        >
          <Search size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
          Search
        </button>
        <button
          className={`nav-button ${activeView === 'dashboard' ? 'active' : ''}`}
          onClick={() => onViewChange('dashboard')}
          disabled={documentCount === 0}
        >
          <BarChart3 size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
          Insights
        </button>
      </nav>

      <div className="app-status">
        <div className="status-item">
          <FileText size={14} />
          <span>{documentCount} documents</span>
        </div>
        {processingCount > 0 && (
          <div className="status-item text-info">
            <div className="spinner" />
            <span>{processingCount} processing</span>
          </div>
        )}
      </div>
    </header>
  );
}
