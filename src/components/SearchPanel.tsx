/**
 * Search Panel Component
 * Displays search results with relevance scoring and explanations
 */

import { SearchQuery, SearchResult, Document } from '../types';
import { Search, FileText, X } from 'lucide-react';
import './SearchPanel.css';

interface SearchPanelProps {
  query: SearchQuery | null;
  results: SearchResult[];
  documents: Document[];
  onDocumentSelect: (documentId: string) => void;
  onClearSearch: () => void;
}

export default function SearchPanel({
  query,
  results,
  documents,
  onDocumentSelect,
  onClearSearch,
}: SearchPanelProps) {
  if (!query) {
    return (
      <div className="search-panel-empty">
        <Search size={48} className="empty-icon" />
        <h3>Search Documents</h3>
        <p className="text-secondary">
          Enter a query to search across all processed documents
        </p>
      </div>
    );
  }

  const getDocument = (docId: string) => documents.find(d => d.id === docId);

  return (
    <div className="search-panel">
      <div className="search-panel-header">
        <div className="search-query-display">
          <Search size={20} />
          <div>
            <div className="query-text">{query.keyword}</div>
            <div className="query-meta text-tertiary">
              {results.length} results
              {query.semanticEnabled && ' • Semantic search enabled'}
            </div>
          </div>
        </div>
        <button onClick={onClearSearch} className="clear-search-button">
          <X size={18} />
          Clear
        </button>
      </div>

      {results.length === 0 && (
        <div className="no-results">
          <Search size={48} className="empty-icon" />
          <h3>No Results Found</h3>
          <p className="text-secondary">
            Try different keywords or check your filters
          </p>
        </div>
      )}

      <div className="search-results-list">
        {results.map((result) => {
          const document = getDocument(result.documentId);
          if (!document) return null;

          return (
            <div
              key={result.documentId}
              className="search-result-item"
              onClick={() => onDocumentSelect(result.documentId)}
            >
              <div className="result-header">
                <FileText size={18} />
                <div className="result-title-section">
                  <div className="result-title">{document.name}</div>
                  <div className="result-meta text-tertiary">
                    {document.summary?.primaryTopic || 'General'}
                    {' • '}
                    {document.uploadedAt.toLocaleDateString()}
                  </div>
                </div>
                <div className="relevance-score">
                  <div className="relevance-value">{result.relevanceScore}</div>
                  <div className="relevance-label text-tertiary">relevance</div>
                </div>
              </div>

              <div className="result-explanation text-secondary">
                {result.explanation}
              </div>

              {result.matchedConcepts.length > 0 && (
                <div className="matched-concepts">
                  {result.matchedConcepts.map((concept) => (
                    <span key={concept} className="concept-badge">
                      {concept}
                    </span>
                  ))}
                </div>
              )}

              {result.snippet && (
                <div
                  className="result-snippet"
                  dangerouslySetInnerHTML={{ __html: result.snippet }}
                />
              )}

              {result.matchedEntities.length > 0 && (
                <div className="matched-entities text-tertiary">
                  {result.matchedEntities.length} matching entities
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
