/**
 * Main Application Component
 * 
 * Architecture:
 * - Multi-panel layout with resizable sections
 * - Centralized state management using React hooks
 * - Document processing pipeline coordinated at this level
 * - Cross-component communication via props and callbacks
 */

import { useState, useEffect } from 'react';
import { 
  Document, 
  ProcessingState, 
  SearchQuery, 
  SearchResult, 
  CrossDocumentInsights,
  ActiveView,
  ExtractedEntity
} from './types';
import { processDocument, generateCrossDocumentInsights } from './services/aiEngine';
import { performSearch } from './services/searchEngine';

// Components
import Header from './components/Header';
import DocumentUpload from './components/DocumentUpload';
import DocumentList from './components/DocumentList';
import DocumentViewer from './components/DocumentViewer';
import EntityPanel from './components/EntityPanel';
import SearchPanel from './components/SearchPanel';
import InsightDashboard from './components/InsightDashboard';

import './App.css';

function App() {
  // ============================================================================
  // STATE MANAGEMENT
  // ============================================================================

  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('upload');
  const [searchQuery, setSearchQuery] = useState<SearchQuery | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [crossDocumentInsights, setCrossDocumentInsights] = useState<CrossDocumentInsights | null>(null);

  const selectedDocument = documents.find(d => d.id === selectedDocumentId);
  const allEntities = documents.flatMap(d => d.entities || []);
  const selectedEntity = allEntities.find(e => e.id === selectedEntityId);

  // ============================================================================
  // DOCUMENT UPLOAD & PROCESSING
  // ============================================================================

  /**
   * Handle file upload and initiate processing pipeline
   */
  const handleFileUpload = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);

    for (const file of fileArray) {
      const document: Document = {
        id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: file.name,
        type: file.type || file.name.substring(file.name.lastIndexOf('.')),
        size: file.size,
        uploadedAt: new Date(),
        state: 'queued',
      };

      // Add document immediately
      setDocuments(prev => [...prev, document]);

      // Start processing asynchronously
      processDocumentAsync(document);
    }

    // Switch to document list view after upload
    if (activeView === 'upload') {
      setActiveView('document-viewer');
    }
  };

  /**
   * Process document through AI pipeline with state updates
   */
  const processDocumentAsync = async (document: Document) => {
    try {
      const processedDoc = await processDocument(
        document,
        (state: ProcessingState, error?) => {
          setDocuments(prev => prev.map(d => 
            d.id === document.id 
              ? { ...d, state, error }
              : d
          ));
        }
      );

      setDocuments(prev => prev.map(d => 
        d.id === document.id ? processedDoc : d
      ));

      // Regenerate cross-document insights when a new document completes
      updateCrossDocumentInsights();
    } catch (error) {
      console.error('Failed to process document:', error);
      setDocuments(prev => prev.map(d => 
        d.id === document.id 
          ? { ...d, state: 'failed' as ProcessingState, error: 'parsing_failed' }
          : d
      ));
    }
  };

  /**
   * Regenerate cross-document insights
   */
  const updateCrossDocumentInsights = () => {
    const completedDocs = documents.filter(d => d.state === 'completed');
    if (completedDocs.length > 0) {
      const insights = generateCrossDocumentInsights(documents);
      setCrossDocumentInsights(insights);
    }
  };

  // Update insights when documents change
  useEffect(() => {
    const completedCount = documents.filter(d => d.state === 'completed').length;
    if (completedCount > 0) {
      updateCrossDocumentInsights();
    }
  }, [documents.filter(d => d.state === 'completed').length]);

  // ============================================================================
  // SEARCH & FILTERING
  // ============================================================================

  /**
   * Execute search across all documents
   */
  const handleSearch = (query: SearchQuery) => {
    setSearchQuery(query);
    const results = performSearch(documents, query);
    setSearchResults(results);
    setActiveView('search');
  };

  /**
   * Clear search and return to previous view
   */
  const handleClearSearch = () => {
    setSearchQuery(null);
    setSearchResults([]);
    setActiveView('document-viewer');
  };

  // ============================================================================
  // ENTITY INTERACTION
  // ============================================================================

  /**
   * Handle entity selection (highlights all occurrences)
   */
  const handleEntitySelect = (entityId: string) => {
    setSelectedEntityId(entityId);
    
    // Find document containing this entity
    const docWithEntity = documents.find(d => 
      d.entities?.some(e => e.id === entityId)
    );
    
    if (docWithEntity) {
      setSelectedDocumentId(docWithEntity.id);
      setActiveView('document-viewer');
    }
  };

  // ============================================================================
  // DOCUMENT MANAGEMENT
  // ============================================================================

  /**
   * Select a document for viewing
   */
  const handleDocumentSelect = (documentId: string) => {
    setSelectedDocumentId(documentId);
    setSelectedEntityId(null);
    setActiveView('document-viewer');
  };

  /**
   * Delete a document
   */
  const handleDocumentDelete = (documentId: string) => {
    setDocuments(prev => prev.filter(d => d.id !== documentId));
    if (selectedDocumentId === documentId) {
      setSelectedDocumentId(null);
    }
    updateCrossDocumentInsights();
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="app">
      <Header 
        activeView={activeView}
        onViewChange={setActiveView}
        documentCount={documents.length}
        processingCount={documents.filter(d => 
          d.state === 'queued' || d.state === 'parsing' || d.state === 'analyzing'
        ).length}
      />

      <div className="app-body">
        {/* LEFT PANEL: Document List */}
        <aside className="sidebar sidebar-left">
          <DocumentList 
            documents={documents}
            selectedDocumentId={selectedDocumentId}
            onDocumentSelect={handleDocumentSelect}
            onDocumentDelete={handleDocumentDelete}
          />
        </aside>

        {/* CENTER PANEL: Main Content Area */}
        <main className="main-content">
          {activeView === 'upload' && (
            <DocumentUpload 
              onFileUpload={handleFileUpload}
              documents={documents}
            />
          )}

          {activeView === 'document-viewer' && selectedDocument && (
            <DocumentViewer 
              document={selectedDocument}
              selectedEntityId={selectedEntityId}
              onEntitySelect={handleEntitySelect}
            />
          )}

          {activeView === 'document-viewer' && !selectedDocument && (
            <div className="empty-state">
              <h3>No Document Selected</h3>
              <p className="text-secondary">
                Select a document from the list or upload new files to begin analysis.
              </p>
            </div>
          )}

          {activeView === 'search' && (
            <SearchPanel 
              query={searchQuery}
              results={searchResults}
              documents={documents}
              onDocumentSelect={handleDocumentSelect}
              onClearSearch={handleClearSearch}
            />
          )}

          {activeView === 'dashboard' && (
            <InsightDashboard 
              insights={crossDocumentInsights}
              documents={documents}
              onEntitySelect={handleEntitySelect}
              onDocumentSelect={handleDocumentSelect}
            />
          )}
        </main>

        {/* RIGHT PANEL: Entity Panel / Search Controls */}
        <aside className="sidebar sidebar-right">
          {activeView === 'document-viewer' && selectedDocument && (
            <EntityPanel 
              document={selectedDocument}
              selectedEntityId={selectedEntityId}
              onEntitySelect={handleEntitySelect}
            />
          )}

          {(activeView === 'upload' || activeView === 'search' || activeView === 'dashboard') && (
            <div className="search-controls-panel">
              <h3>Search Documents</h3>
              <div className="search-form">
                <input 
                  type="search"
                  placeholder="Search across all documents..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const keyword = (e.target as HTMLInputElement).value;
                      if (keyword.trim()) {
                        handleSearch({
                          keyword,
                          semanticEnabled: true,
                          filters: {}
                        });
                      }
                    }
                  }}
                />
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default App;
