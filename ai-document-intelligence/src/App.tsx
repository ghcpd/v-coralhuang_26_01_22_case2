/**
 * ============================================================================
 * AI Document Intelligence Platform - Main Application
 * ============================================================================
 * 
 * Root component implementing the multi-panel layout with:
 * - Left sidebar: Document upload and list
 * - Center: Main content area (viewer/search/dashboard)
 * - Right sidebar: Entity panel
 * - Top navigation: Panel switching
 * 
 * Layout Strategy:
 * - Fixed header with navigation
 * - Resizable panels using CSS Grid
 * - Collapsible sidebars for focused viewing
 * - Responsive adjustments for different screen sizes
 */

import React from 'react';
import { 
  Upload, 
  FileText, 
  Search, 
  BarChart3, 
  PanelLeftClose, 
  PanelRightClose,
  Brain
} from 'lucide-react';
import { DocumentIntelligenceProvider, useDocumentIntelligence } from './context/DocumentIntelligenceContext';
import { DocumentUploadPanel } from './components/DocumentUpload';
import { DocumentViewerPanel } from './components/DocumentViewer';
import { EntityPanel } from './components/EntityPanel';
import { SearchPanel } from './components/SearchPanel';
import { InsightDashboard } from './components/InsightDashboard';
import './App.css';

/**
 * Main application component with provider wrapper.
 */
function App() {
  return (
    <DocumentIntelligenceProvider>
      <AppLayout />
    </DocumentIntelligenceProvider>
  );
}

/**
 * Application layout component.
 */
function AppLayout() {
  const { state, updateUIState } = useDocumentIntelligence();
  const { activePanel, entityPanelVisible } = state.uiState;

  const toggleEntityPanel = () => {
    updateUIState({ entityPanelVisible: !entityPanelVisible });
  };

  const setActivePanel = (panel: 'upload' | 'document' | 'search' | 'dashboard') => {
    updateUIState({ activePanel: panel });
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="header-brand">
          <Brain className="brand-icon" size={24} />
          <h1>Document Intelligence</h1>
        </div>

        {/* Navigation */}
        <nav className="main-nav">
          <button
            className={`nav-btn ${activePanel === 'document' ? 'active' : ''}`}
            onClick={() => setActivePanel('document')}
          >
            <FileText size={16} />
            <span>Viewer</span>
          </button>
          <button
            className={`nav-btn ${activePanel === 'search' ? 'active' : ''}`}
            onClick={() => setActivePanel('search')}
          >
            <Search size={16} />
            <span>Search</span>
          </button>
          <button
            className={`nav-btn ${activePanel === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActivePanel('dashboard')}
          >
            <BarChart3 size={16} />
            <span>Insights</span>
          </button>
        </nav>

        {/* Panel Toggles */}
        <div className="header-actions">
          <button
            className={`panel-toggle-btn ${entityPanelVisible ? 'active' : ''}`}
            onClick={toggleEntityPanel}
            title={entityPanelVisible ? 'Hide entity panel' : 'Show entity panel'}
          >
            {entityPanelVisible ? <PanelRightClose size={18} /> : <PanelRightClose size={18} />}
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <main className={`app-main ${entityPanelVisible ? 'with-entity-panel' : ''}`}>
        {/* Left Sidebar - Upload Panel */}
        <aside className="sidebar-left">
          <DocumentUploadPanel />
        </aside>

        {/* Center Content */}
        <section className="main-content">
          {activePanel === 'document' && <DocumentViewerPanel />}
          {activePanel === 'search' && <SearchPanel />}
          {activePanel === 'dashboard' && <InsightDashboard />}
        </section>

        {/* Right Sidebar - Entity Panel */}
        {entityPanelVisible && activePanel === 'document' && (
          <aside className="sidebar-right">
            <EntityPanel />
          </aside>
        )}
      </main>

      {/* Processing Queue Indicator */}
      <ProcessingIndicator />
    </div>
  );
}

/**
 * Global processing queue indicator.
 */
function ProcessingIndicator() {
  const { processingDocuments } = useDocumentIntelligence();

  if (processingDocuments.length === 0) {
    return null;
  }

  return (
    <div className="processing-indicator">
      <div className="processing-pulse" />
      <span>Processing {processingDocuments.length} document{processingDocuments.length !== 1 ? 's' : ''}</span>
    </div>
  );
}

export default App;
