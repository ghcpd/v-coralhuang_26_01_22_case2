/**
 * ============================================================================
 * Search Panel
 * ============================================================================
 * 
 * Cross-document search interface with keyword and semantic search modes.
 * Includes advanced filters for entity types, document status, and confidence.
 * 
 * Features:
 * - Search mode toggle (keyword/semantic/hybrid)
 * - Advanced filters panel
 * - Search results with relevance explanation
 * - Click to navigate to document
 */

import React, { useState, useCallback, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  X, 
  ChevronDown, 
  ChevronRight,
  FileText,
  Tag,
  Sparkles,
  Zap
} from 'lucide-react';
import { useDocumentIntelligence } from '../../context/DocumentIntelligenceContext';
import { executeSearch } from '../../services/mockAI';
import { debounce, getEntityColor } from '../../utils/helpers';
import type { SearchQuery, SearchFilters, EntityType, SearchResult } from '../../types';
import './SearchPanel.css';

const ENTITY_TYPES: EntityType[] = ['person', 'organization', 'date', 'metric', 'location', 'concept'];

const DEFAULT_FILTERS: SearchFilters = {
  entityTypes: [],
  documentStatus: ['completed'],
  confidenceRange: { min: 0, max: 100 },
  dateRange: { start: null, end: null },
  fileTypes: [],
};

export const SearchPanel: React.FC = () => {
  const { state, selectDocument, updateUIState, setSearchQuery, setSearchResults } = useDocumentIntelligence();
  
  const [searchText, setSearchText] = useState('');
  const [searchMode, setSearchMode] = useState<'keyword' | 'semantic' | 'hybrid'>('hybrid');
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Debounced search function
  const performSearch = useCallback(
    debounce((text: string, mode: 'keyword' | 'semantic' | 'hybrid', searchFilters: SearchFilters) => {
      if (!text.trim()) {
        setSearchResults([]);
        setSearchQuery(null);
        setIsSearching(false);
        return;
      }

      const query: SearchQuery = {
        text,
        searchMode: mode,
        filters: searchFilters,
      };

      setSearchQuery(query);
      const results = executeSearch(query, state.documents);
      setSearchResults(results);
      setIsSearching(false);
    }, 300),
    [state.documents, setSearchQuery, setSearchResults]
  );

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setSearchText(text);
    setIsSearching(true);
    performSearch(text, searchMode, filters);
  };

  const handleModeChange = (mode: 'keyword' | 'semantic' | 'hybrid') => {
    setSearchMode(mode);
    if (searchText.trim()) {
      setIsSearching(true);
      performSearch(searchText, mode, filters);
    }
  };

  const handleFilterChange = (newFilters: SearchFilters) => {
    setFilters(newFilters);
    if (searchText.trim()) {
      setIsSearching(true);
      performSearch(searchText, searchMode, newFilters);
    }
  };

  const clearSearch = () => {
    setSearchText('');
    setSearchResults([]);
    setSearchQuery(null);
  };

  const handleResultClick = (result: SearchResult) => {
    selectDocument(result.documentId);
    updateUIState({ activePanel: 'document' });
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.entityTypes.length > 0) count++;
    if (filters.confidenceRange.min > 0 || filters.confidenceRange.max < 100) count++;
    if (filters.fileTypes.length > 0) count++;
    return count;
  }, [filters]);

  return (
    <div className="search-panel">
      {/* Search Header */}
      <div className="search-header">
        <h2>Cross-Document Search</h2>
        <span className="document-count">{state.documents.filter(d => d.processingState.status === 'completed').length} searchable</span>
      </div>

      {/* Search Input */}
      <div className="search-input-wrapper">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search across all documents..."
          value={searchText}
          onChange={handleSearchChange}
        />
        {searchText && (
          <button className="clear-search-btn" onClick={clearSearch}>
            <X size={14} />
          </button>
        )}
      </div>

      {/* Search Mode Toggle */}
      <div className="search-mode-toggle">
        <button
          className={`mode-btn ${searchMode === 'keyword' ? 'active' : ''}`}
          onClick={() => handleModeChange('keyword')}
          title="Exact text matching"
        >
          <Search size={14} />
          <span>Keyword</span>
        </button>
        <button
          className={`mode-btn ${searchMode === 'semantic' ? 'active' : ''}`}
          onClick={() => handleModeChange('semantic')}
          title="Concept-based similarity"
        >
          <Sparkles size={14} />
          <span>Semantic</span>
        </button>
        <button
          className={`mode-btn ${searchMode === 'hybrid' ? 'active' : ''}`}
          onClick={() => handleModeChange('hybrid')}
          title="Combined keyword + semantic"
        >
          <Zap size={14} />
          <span>Hybrid</span>
        </button>
      </div>

      {/* Filter Toggle */}
      <button 
        className={`filter-toggle ${showFilters ? 'active' : ''}`}
        onClick={() => setShowFilters(!showFilters)}
      >
        <Filter size={14} />
        <span>Filters</span>
        {activeFilterCount > 0 && (
          <span className="filter-badge">{activeFilterCount}</span>
        )}
        {showFilters ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>

      {/* Filters Panel */}
      {showFilters && (
        <FiltersPanel 
          filters={filters} 
          onChange={handleFilterChange} 
        />
      )}

      {/* Search Results */}
      <div className="search-results">
        {isSearching ? (
          <div className="searching-indicator">
            <div className="search-spinner" />
            <span>Searching...</span>
          </div>
        ) : searchText.trim() === '' ? (
          <div className="search-empty">
            <Search size={32} className="empty-icon" />
            <p>Enter a search query to find information across all documents</p>
            <p className="hint">Try searching for entities, topics, or specific terms</p>
          </div>
        ) : state.searchResults.length === 0 ? (
          <div className="no-results">
            <p>No results found for "{searchText}"</p>
            <p className="hint">Try different keywords or adjust filters</p>
          </div>
        ) : (
          <>
            <div className="results-header">
              <span>{state.searchResults.length} result{state.searchResults.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="results-list">
              {state.searchResults.map(result => (
                <SearchResultCard
                  key={result.documentId}
                  result={result}
                  onClick={() => handleResultClick(result)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/**
 * Filters panel component.
 */
interface FiltersPanelProps {
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
}

const FiltersPanel: React.FC<FiltersPanelProps> = ({ filters, onChange }) => {
  const toggleEntityType = (type: EntityType) => {
    const newTypes = filters.entityTypes.includes(type)
      ? filters.entityTypes.filter(t => t !== type)
      : [...filters.entityTypes, type];
    onChange({ ...filters, entityTypes: newTypes });
  };

  const handleConfidenceChange = (min: number, max: number) => {
    onChange({ ...filters, confidenceRange: { min, max } });
  };

  const resetFilters = () => {
    onChange(DEFAULT_FILTERS);
  };

  return (
    <div className="filters-panel">
      {/* Entity Type Filter */}
      <div className="filter-section">
        <label className="filter-label">Entity Types</label>
        <div className="entity-type-chips">
          {ENTITY_TYPES.map(type => {
            const colors = getEntityColor(type);
            const isActive = filters.entityTypes.includes(type);
            return (
              <button
                key={type}
                className={`entity-chip ${isActive ? 'active' : ''}`}
                onClick={() => toggleEntityType(type)}
                style={isActive ? {
                  backgroundColor: colors.bg,
                  borderColor: colors.border,
                  color: colors.text,
                } : {}}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      {/* Confidence Range */}
      <div className="filter-section">
        <label className="filter-label">
          Confidence Range: {filters.confidenceRange.min}% - {filters.confidenceRange.max}%
        </label>
        <div className="confidence-sliders">
          <input
            type="range"
            min="0"
            max="100"
            value={filters.confidenceRange.min}
            onChange={(e) => handleConfidenceChange(parseInt(e.target.value), filters.confidenceRange.max)}
            className="confidence-slider"
          />
          <input
            type="range"
            min="0"
            max="100"
            value={filters.confidenceRange.max}
            onChange={(e) => handleConfidenceChange(filters.confidenceRange.min, parseInt(e.target.value))}
            className="confidence-slider"
          />
        </div>
      </div>

      {/* Reset Button */}
      <button className="reset-filters-btn" onClick={resetFilters}>
        Reset Filters
      </button>
    </div>
  );
};

/**
 * Search result card component.
 */
interface SearchResultCardProps {
  result: SearchResult;
  onClick: () => void;
}

const SearchResultCard: React.FC<SearchResultCardProps> = ({ result, onClick }) => {
  return (
    <button className="search-result-card" onClick={onClick}>
      <div className="result-header">
        <div className="result-document">
          <FileText size={14} />
          <span className="result-name">{result.documentName}</span>
        </div>
        <div className="result-score">
          <span className="score-value">{result.relevanceScore}%</span>
          <span className="score-label">relevance</span>
        </div>
      </div>

      <p className="result-explanation">{result.explanation}</p>

      {result.matches.length > 0 && (
        <div className="result-matches">
          {result.matches.slice(0, 3).map((match, index) => (
            <div key={index} className="match-item">
              <Tag size={10} className="match-icon" />
              <span className="match-type">{match.type}:</span>
              <span className="match-context">
                {match.context.length > 100 
                  ? match.context.slice(0, 100) + '...' 
                  : match.context
                }
              </span>
            </div>
          ))}
          {result.matches.length > 3 && (
            <span className="more-matches">+{result.matches.length - 3} more matches</span>
          )}
        </div>
      )}
    </button>
  );
};

export default SearchPanel;
