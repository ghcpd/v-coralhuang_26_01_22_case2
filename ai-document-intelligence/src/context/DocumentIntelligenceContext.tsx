/**
 * ============================================================================
 * Document Intelligence Context - Global State Management
 * ============================================================================
 * 
 * This context provides centralized state management for the document
 * intelligence platform. It uses React's useReducer for predictable
 * state updates and useContext for global access.
 * 
 * State Architecture:
 * - Documents are stored in a flat array for efficient iteration
 * - Selected document ID enables O(1) lookup when needed
 * - Processing queue manages concurrent document processing
 * - Dashboard data is computed and cached separately
 * 
 * Performance Considerations:
 * - Memoized selectors prevent unnecessary re-renders
 * - Actions are batched where possible
 * - Large document content is loaded lazily
 */

import React, { createContext, useContext, useReducer, useCallback, useMemo } from 'react';
import type { 
  AppState, 
  AppAction, 
  Document, 
  ProcessingState, 
  DocumentAnalysis,
  SearchQuery,
  SearchResult,
  DashboardData,
  UIState 
} from '../types';

// ============================================================================
// Initial State
// ============================================================================

const initialUIState: UIState = {
  activePanel: 'upload',
  entityPanelVisible: true,
  selectedEntityId: null,
  uploadDropzoneActive: false,
  processingLogVisible: false,
};

const initialState: AppState = {
  documents: [],
  selectedDocumentId: null,
  searchQuery: null,
  searchResults: [],
  dashboardData: null,
  processingQueue: [],
  uiState: initialUIState,
};

// ============================================================================
// Reducer
// ============================================================================

/**
 * Main state reducer implementing all document intelligence operations.
 * 
 * Design principles:
 * - Pure function with no side effects
 * - Returns new state references only when data changes
 * - Maintains referential equality for unchanged portions
 */
function documentIntelligenceReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'ADD_DOCUMENT': {
      return {
        ...state,
        documents: [...state.documents, action.document],
        processingQueue: [...state.processingQueue, action.document.id],
      };
    }

    case 'UPDATE_DOCUMENT': {
      return {
        ...state,
        documents: state.documents.map(doc =>
          doc.id === action.documentId
            ? { ...doc, ...action.updates }
            : doc
        ),
      };
    }

    case 'REMOVE_DOCUMENT': {
      return {
        ...state,
        documents: state.documents.filter(doc => doc.id !== action.documentId),
        processingQueue: state.processingQueue.filter(id => id !== action.documentId),
        selectedDocumentId: state.selectedDocumentId === action.documentId 
          ? null 
          : state.selectedDocumentId,
      };
    }

    case 'SET_PROCESSING_STATE': {
      const updatedDocs = state.documents.map(doc =>
        doc.id === action.documentId
          ? { ...doc, processingState: action.state }
          : doc
      );
      
      // Remove from queue if completed or failed
      const removeFromQueue = 
        action.state.status === 'completed' || action.state.status === 'failed';
      
      return {
        ...state,
        documents: updatedDocs,
        processingQueue: removeFromQueue
          ? state.processingQueue.filter(id => id !== action.documentId)
          : state.processingQueue,
      };
    }

    case 'SET_ANALYSIS': {
      return {
        ...state,
        documents: state.documents.map(doc =>
          doc.id === action.documentId
            ? { ...doc, analysis: action.analysis }
            : doc
        ),
      };
    }

    case 'SELECT_DOCUMENT': {
      return {
        ...state,
        selectedDocumentId: action.documentId,
        uiState: {
          ...state.uiState,
          activePanel: action.documentId ? 'document' : state.uiState.activePanel,
        },
      };
    }

    case 'SET_SEARCH_QUERY': {
      return {
        ...state,
        searchQuery: action.query,
        uiState: {
          ...state.uiState,
          activePanel: action.query ? 'search' : state.uiState.activePanel,
        },
      };
    }

    case 'SET_SEARCH_RESULTS': {
      return {
        ...state,
        searchResults: action.results,
      };
    }

    case 'UPDATE_DASHBOARD': {
      return {
        ...state,
        dashboardData: action.data,
      };
    }

    case 'UPDATE_UI_STATE': {
      return {
        ...state,
        uiState: { ...state.uiState, ...action.updates },
      };
    }

    case 'RETRY_PROCESSING': {
      const doc = state.documents.find(d => d.id === action.documentId);
      if (!doc || doc.processingState.status !== 'failed') {
        return state;
      }
      
      const newState: ProcessingState = {
        status: 'queued',
        queuePosition: state.processingQueue.length,
        enqueuedAt: new Date(),
        estimatedStartTime: new Date(Date.now() + state.processingQueue.length * 3000),
      };
      
      return {
        ...state,
        documents: state.documents.map(d =>
          d.id === action.documentId
            ? { ...d, processingState: newState }
            : d
        ),
        processingQueue: [...state.processingQueue, action.documentId],
      };
    }

    default:
      return state;
  }
}

// ============================================================================
// Context Definition
// ============================================================================

interface DocumentIntelligenceContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  
  // Convenience methods for common operations
  addDocument: (document: Document) => void;
  updateDocument: (documentId: string, updates: Partial<Document>) => void;
  removeDocument: (documentId: string) => void;
  setProcessingState: (documentId: string, state: ProcessingState) => void;
  setAnalysis: (documentId: string, analysis: DocumentAnalysis) => void;
  selectDocument: (documentId: string | null) => void;
  setSearchQuery: (query: SearchQuery | null) => void;
  setSearchResults: (results: SearchResult[]) => void;
  updateDashboard: (data: DashboardData) => void;
  updateUIState: (updates: Partial<UIState>) => void;
  retryProcessing: (documentId: string) => void;
  
  // Computed selectors
  selectedDocument: Document | null;
  completedDocuments: Document[];
  processingDocuments: Document[];
  failedDocuments: Document[];
}

const DocumentIntelligenceContext = createContext<DocumentIntelligenceContextValue | null>(null);

// ============================================================================
// Provider Component
// ============================================================================

interface DocumentIntelligenceProviderProps {
  children: React.ReactNode;
}

export function DocumentIntelligenceProvider({ children }: DocumentIntelligenceProviderProps) {
  const [state, dispatch] = useReducer(documentIntelligenceReducer, initialState);

  // Memoized action creators
  const addDocument = useCallback((document: Document) => {
    dispatch({ type: 'ADD_DOCUMENT', document });
  }, []);

  const updateDocument = useCallback((documentId: string, updates: Partial<Document>) => {
    dispatch({ type: 'UPDATE_DOCUMENT', documentId, updates });
  }, []);

  const removeDocument = useCallback((documentId: string) => {
    dispatch({ type: 'REMOVE_DOCUMENT', documentId });
  }, []);

  const setProcessingState = useCallback((documentId: string, processingState: ProcessingState) => {
    dispatch({ type: 'SET_PROCESSING_STATE', documentId, state: processingState });
  }, []);

  const setAnalysis = useCallback((documentId: string, analysis: DocumentAnalysis) => {
    dispatch({ type: 'SET_ANALYSIS', documentId, analysis });
  }, []);

  const selectDocument = useCallback((documentId: string | null) => {
    dispatch({ type: 'SELECT_DOCUMENT', documentId });
  }, []);

  const setSearchQuery = useCallback((query: SearchQuery | null) => {
    dispatch({ type: 'SET_SEARCH_QUERY', query });
  }, []);

  const setSearchResults = useCallback((results: SearchResult[]) => {
    dispatch({ type: 'SET_SEARCH_RESULTS', results });
  }, []);

  const updateDashboard = useCallback((data: DashboardData) => {
    dispatch({ type: 'UPDATE_DASHBOARD', data });
  }, []);

  const updateUIState = useCallback((updates: Partial<UIState>) => {
    dispatch({ type: 'UPDATE_UI_STATE', updates });
  }, []);

  const retryProcessing = useCallback((documentId: string) => {
    dispatch({ type: 'RETRY_PROCESSING', documentId });
  }, []);

  // Memoized selectors
  const selectedDocument = useMemo(() => 
    state.documents.find(doc => doc.id === state.selectedDocumentId) || null,
    [state.documents, state.selectedDocumentId]
  );

  const completedDocuments = useMemo(() =>
    state.documents.filter(doc => doc.processingState.status === 'completed'),
    [state.documents]
  );

  const processingDocuments = useMemo(() =>
    state.documents.filter(doc => 
      ['queued', 'parsing', 'analyzing'].includes(doc.processingState.status)
    ),
    [state.documents]
  );

  const failedDocuments = useMemo(() =>
    state.documents.filter(doc => doc.processingState.status === 'failed'),
    [state.documents]
  );

  const contextValue = useMemo<DocumentIntelligenceContextValue>(() => ({
    state,
    dispatch,
    addDocument,
    updateDocument,
    removeDocument,
    setProcessingState,
    setAnalysis,
    selectDocument,
    setSearchQuery,
    setSearchResults,
    updateDashboard,
    updateUIState,
    retryProcessing,
    selectedDocument,
    completedDocuments,
    processingDocuments,
    failedDocuments,
  }), [
    state,
    addDocument,
    updateDocument,
    removeDocument,
    setProcessingState,
    setAnalysis,
    selectDocument,
    setSearchQuery,
    setSearchResults,
    updateDashboard,
    updateUIState,
    retryProcessing,
    selectedDocument,
    completedDocuments,
    processingDocuments,
    failedDocuments,
  ]);

  return (
    <DocumentIntelligenceContext.Provider value={contextValue}>
      {children}
    </DocumentIntelligenceContext.Provider>
  );
}

// ============================================================================
// Hook for consuming context
// ============================================================================

export function useDocumentIntelligence(): DocumentIntelligenceContextValue {
  const context = useContext(DocumentIntelligenceContext);
  if (!context) {
    throw new Error(
      'useDocumentIntelligence must be used within a DocumentIntelligenceProvider'
    );
  }
  return context;
}

export default DocumentIntelligenceContext;
